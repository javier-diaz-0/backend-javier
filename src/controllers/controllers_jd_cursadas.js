import coneccionDB from '../database.js';

export const getActasCursadas = async (req, res) => {
    try {
        // 1. Cambiar search_path
        await coneccionDB.query("SET search_path = negocio");

        // 2. Ejecutar la consulta principal
        const sqlstr = `SELECT distinct 
	a.nro_acta, a.origen, c.nombre, 
	concat (pe.anio_academico, '- ', pe.nombre) as periodo,
	concat (e.codigo, '- ', e.nombre) as materia,
	pr.nombre as per_nombre, 
	c.ubicacion, 
	a.fecha_cierre,
	concat (p.apellido, ', ', p.nombres) as docente,
	dr.nombre as cargo,
	(select pc.email from negocio.mdp_personas_contactos pc where pc.persona = p.persona  and pc.contacto_tipo = 'MP' ) as mail,
	COALESCE ((select pc.email 
		from negocio.mdp_personas_contactos pc 
		where pc.persona = p.persona 
			and pc.contacto_tipo in ('MP' , 'MS', 'MI' )
		order by  pc.contacto_tipo = 'MI' DESC,
			pc.contacto_tipo = 'MP' DESC,
			pc.contacto_tipo = 'MS' DESC
			LIMIT 1), '') as mail_en_siu
	

FROM 
	negocio.sga_actas a,
	---negocio.sga_evaluaciones ev,
	negocio.sga_comisiones c,
	negocio.sga_elementos e,
	---negocio.sga_llamados_mesa ll,
	---negocio.sga_mesas_examen me
	negocio.sga_docentes_comision dc,
	negocio.sga_docentes d,
	negocio.mdp_personas p,
	negocio.sga_docentes_responsabilidades dr,
	negocio.sga_periodos_lectivos pl,
	negocio.sga_periodos pe,
	negocio.sga_comisiones_propuestas cp,
	negocio.sga_propuestas pr
	

WHERE 
	----a.estado = 'A'
	a.origen in ('P', 'R') ---or a.origen = 'E'
	---and a.evaluacion = ev.evaluacion
	and (a.comision = c.comision)--- or (a.llamado_mesa = ll.llamado_mesa and ll.mesa_examen = me.mesa_examen))
	and (c.elemento = e.elemento)--- or me.elemento = e.elemento)
	and dc.comision = c.comision
	and d.docente = dc.docente 
	and dc.responsabilidad = (select distinct min (responsabilidad) from negocio.sga_docentes_comision dc where dc.comision = c.comision) 
	---and dc.docente = (select min (docente) from negocio.sga_docentes_comision dc where dc.comision = c.comision)--- and d.persona = p.persona)  --- no trae nada porque el docente minimo puede no ser el mismo que tiene el rol minimo----
	and d.persona = p.persona
	and dc.responsabilidad = dr.responsabilidad
	and c.periodo_lectivo = pl.periodo_lectivo
	and pe.periodo = pl.periodo
	and pe.anio_academico > 2024
	and cp.comision = c.comision
	and cp.propuesta = pr.propuesta
	and a.tipo_acta = 'N' 
	and a.estado != 'B'
	----and e.codigo not in ('04120','04130', '04140')
	---and e.elemento = 596 
	order by pr.nombre, materia `;

        const resu = await coneccionDB.query(sqlstr);

        if (resu && Array.isArray(resu.rows)) {
            if (resu.rows.length > 0) {
                return res.status(200).send(resu.rows);
            } else {
                return res.status(404).send({ message: 'No se encontraron actas docentes con los criterios especificados.' });
            }
        } else {
            console.error('Estructura inesperada en resu:', resu);
            return res.status(500).send({
                message: 'Error en el formato del resultado de la consulta.',
                rawResult: resu
            });
        }
    } catch (error) {
        console.error('Error al obtener actas docentes:', error);
        return res.status(500).send({
            message: 'Error al obtener las actas docentes.',
            error: error.message
        });
    }
};

export const getTotalInscripciones = async (req, res) => {
    try {
        // 1. Cambiar search_path
        await coneccionDB.query("SET search_path = negocio");

        // 2. Ejecutar la consulta principal
        const sqlstr = `

WITH DatosBase AS (
    SELECT 
        per.anio_academico,
        per.nombre AS periodo_nombre,
        CASE  
            WHEN a.ubicacion = 1 THEN 'MZA'
            WHEN a.ubicacion = 2 THEN 'SRF'
            WHEN a.ubicacion = 3 THEN 'GA' 
            WHEN a.ubicacion = 4 THEN 'ESTE' 
            ELSE 'OTRA'
        END AS ubicacion_nombre,
        concat(e.codigo, '- ', e.nombre) AS materia_nombre,
        c.nombre AS nombre_comision,
        s.nombre AS nombre_subcomision,
        i.inscripcion
    FROM negocio.sga_insc_cursada i
    INNER JOIN negocio.sga_comisiones c ON c.comision = i.comision
    INNER JOIN negocio.sga_elementos e ON e.elemento = c.elemento
    INNER JOIN negocio.sga_periodos_lectivos pl ON pl.periodo_lectivo = c.periodo_lectivo
    INNER JOIN negocio.sga_periodos per ON per.periodo = pl.periodo
    INNER JOIN negocio.sga_alumnos a ON a.alumno = i.alumno
    LEFT JOIN negocio.sga_insc_subcomision sc ON sc.inscripcion = i.inscripcion
    LEFT JOIN negocio.sga_subcomisiones s ON s.subcomision = sc.subcomision
    WHERE per.anio_academico > 2025
      AND a.propuesta != 6
),
TotalesComision AS (
    SELECT 
        anio_academico,
        periodo_nombre,
        ubicacion_nombre,
        materia_nombre,
        nombre_comision, 
        COUNT(DISTINCT inscripcion) as total_inscriptos
    FROM DatosBase
    GROUP BY anio_academico, periodo_nombre, ubicacion_nombre, materia_nombre, nombre_comision
),
TotalesSubcomision AS (
    SELECT 
        anio_academico,
        periodo_nombre,
        ubicacion_nombre,
        materia_nombre,
        nombre_comision,
        nombre_subcomision, 
        COUNT(DISTINCT inscripcion) as total_inscriptos
    FROM DatosBase
    WHERE nombre_subcomision IS NOT NULL
    GROUP BY anio_academico, periodo_nombre, ubicacion_nombre, materia_nombre, nombre_comision, nombre_subcomision
),
ResultadoUnificado AS (
    -- Fila de Total de Comisión
    SELECT 
        anio_academico AS anio,
        periodo_nombre AS periodo,
        ubicacion_nombre AS ubicacion,
        materia_nombre AS materia,
        nombre_comision AS comision,
        'Comisión' AS subcomision, -- Etiqueta solicitada
        total_inscriptos
    FROM TotalesComision

    UNION ALL

    -- Filas de Apertura por Subcomisión
    SELECT 
        anio_academico,
        periodo_nombre,
        ubicacion_nombre,
        materia_nombre,
        nombre_comision,
        nombre_subcomision,
        total_inscriptos
    FROM TotalesSubcomision
)

SELECT * FROM ResultadoUnificado
ORDER BY 
    anio DESC, 
    periodo, 
    ubicacion, 
    materia, 
    comision, 
    -- Se mantiene 'Comisión' al principio del grupo (0) y luego el resto (1)
    (CASE WHEN subcomision = 'Comisión' THEN 0 ELSE 1 END), 
    subcomision;`;

        const resu = await coneccionDB.query(sqlstr);

        if (resu && Array.isArray(resu.rows)) {
            if (resu.rows.length > 0) {
                return res.status(200).send(resu.rows);
            } else {
                return res.status(404).send({ message: 'No se encontraron actas docentes con los criterios especificados.' });
            }
        } else {
            console.error('Estructura inesperada en resu:', resu);
            return res.status(500).send({
                message: 'Error en el formato del resultado de la consulta.',
                rawResult: resu
            });
        }
    } catch (error) {
        console.error('Error al obtener actas docentes:', error);
        return res.status(500).send({
            message: 'Error al obtener las actas docentes.',
            error: error.message
        });
    }
};