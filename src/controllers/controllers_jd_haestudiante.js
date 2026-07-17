import coneccionDB from '../database.js';

export const getHistoriaAcademica = async (req, res) => {
    try {
        // Capturamos el legajo. Al ser texto, Express lo maneja como string automáticamente.
        const { legajo } = req.params;

        if (!legajo) {
            return res.status(400).send({ message: 'Debe proporcionar un legajo en la URL. Ejemplo: /haestudiantes/21851' });
        }

        await coneccionDB.query("SET search_path = negocio");

        const sqlstr = `
        WITH datos_alumno AS (

            -- Buscamos al alumno filtrando por legajo (Texto)

            SELECT a.alumno, a.legajo, p.apellido, p.nombres

            FROM sga_alumnos a

            JOIN mdp_personas p ON a.persona = p.persona

            WHERE a.legajo = $1  -- El driver de node-postgres maneja las comillas automáticamente

            LIMIT 1

        ),

        historia_consolidada AS (

            -- 1. APROBACIONES

            SELECT

                ha.alumno, ha.actividad_codigo AS materia_codigo, ha.actividad_nombre AS materia_nombre,

                ha.fecha AS fecha_referencia, ha.nota, 'APROBADO' AS estado_simulador, 1 AS jerarquia

            FROM vw_hist_academica ha

            WHERE ha.alumno = (SELECT alumno FROM datos_alumno) AND ha.resultado = 'A'



            UNION ALL



            -- 2. REGULARIDADES

            SELECT

                reg.alumno, reg.actividad_codigo, reg.actividad_nombre,

                reg.fecha_vigencia, reg.nota, 'REGULAR' AS estado_simulador, 2 AS jerarquia

            FROM vw_regularidades reg

            WHERE reg.alumno = (SELECT alumno FROM datos_alumno)

              AND reg.resultado = 'A' AND reg.es_vigente = 1

              AND (reg.fecha_vigencia >= CURRENT_DATE OR reg.fecha_vigencia IS NULL)



            UNION ALL



            -- 3. EN CURSO

            SELECT

                ic.alumno, el.codigo, ep.nombre, pl.fecha_inicio_dictado,

                NULL, 'EN CURSO' AS estado_simulador, 3 AS jerarquia

            FROM sga_insc_cursada ic

            JOIN sga_comisiones com ON com.comision = ic.comision

            JOIN sga_elementos el ON el.elemento = com.elemento

            JOIN sga_elementos_revision er ON er.elemento = el.elemento

            JOIN sga_elementos_plan ep ON (ep.elemento_revision = er.elemento_revision AND ep.plan_version = ic.plan_version)

            JOIN sga_periodos_lectivos pl ON pl.periodo_lectivo = com.periodo_lectivo

            JOIN sga_periodos per ON per.periodo = pl.periodo

            WHERE ic.alumno = (SELECT alumno FROM datos_alumno) AND per.fecha_fin >= CURRENT_DATE

        ),

        jerarquizado AS (

            SELECT h.*, ROW_NUMBER() OVER (

                PARTITION BY h.materia_codigo

                ORDER BY h.jerarquia ASC, h.fecha_referencia DESC

            ) as ranking

            FROM historia_consolidada h

        )

        SELECT

            da.legajo,

            da.apellido || ', ' || da.nombres as estudiante,

            j.materia_codigo,

            j.materia_nombre,

            j.estado_simulador,

            to_char(j.fecha_referencia, 'DD/MM/YYYY') as fecha_info,

            j.nota

        FROM jerarquizado j

        INNER JOIN datos_alumno da ON j.alumno = da.alumno -- Cambio a INNER JOIN para mayor precisión

        WHERE j.ranking = 1

        ORDER BY j.materia_codigo ASC;`;

        // Pasamos el legajo en el array de parámetros. 
        // El driver se encarga de enviarlo como texto ('21851') de forma segura.
        const resu = await coneccionDB.query(sqlstr, [String(legajo)]);

        if (resu && resu.rows.length > 0) {
            return res.status(200).send(resu.rows);
        } else {
            return res.status(404).send({ 
                message: `No se encontró actividad académica para el legajo: ${legajo}. Verifique si el legajo es correcto.` 
            });
        }

    } catch (error) {
        console.error('Error técnico:', error);
        return res.status(500).send({ 
            message: 'Error interno en el servidor.', 
            error: error.message 
        });
    }
};

