import coneccionDB from '../database.js';

export const getActasDocentes = async (req, res) => {
    try {
        // 1. Cambiar search_path
        await coneccionDB.query("SET search_path = negocio");

        // 2. Ejecutar la consulta principal
        const sqlstr = `SELECT
            a.nro_acta, a.origen,
            ll.fecha AS fecha_examen, me.nombre,
            CONCAT(e.codigo, '- ', e.nombre) AS materia,
            pr.nombre AS nombre_propuesta,
            d.legajo, CONCAT(p.apellido, ', ', p.nombres) AS docente,
            tr.nombre AS rol,
            COALESCE((
                SELECT mdp_personas_contactos.email
                FROM mdp_personas_contactos
                WHERE
                    mdp_personas_contactos.persona = p.persona
                    AND contacto_tipo IN ('MP','MS','MI')
                ORDER BY contacto_tipo = 'MI' DESC, contacto_tipo = 'MP' DESC, contacto_tipo = 'MS' DESC
                LIMIT 1
            ), '') AS mail
        FROM
            negocio.sga_actas a,
            negocio.sga_elementos e,
            negocio.sga_llamados_mesa ll,
            negocio.sga_mesas_examen me,
            negocio.sga_docentes_mesa_llamado dm,
            negocio.sga_docentes d,
            negocio.mdp_personas p,
            negocio.sga_tribunal_roles tr,
            negocio.sga_mesas_examen_propuestas mp,
            negocio.sga_propuestas pr
        WHERE
            a.estado = 'A'
            AND a.origen = 'E'
            AND a.llamado_mesa = ll.llamado_mesa
            AND ll.mesa_examen = me.mesa_examen
            AND me.elemento = e.elemento
            AND dm.llamado_mesa = ll.llamado_mesa
            AND d.docente = dm.docente
            AND dm.rol = (SELECT DISTINCT MIN(rol) FROM negocio.sga_docentes_mesa_llamado WHERE llamado_mesa = ll.llamado_mesa)
            AND dm.docente = (SELECT MIN(docente) FROM negocio.sga_docentes_mesa_llamado WHERE llamado_mesa = ll.llamado_mesa)
            AND d.persona = p.persona
            AND dm.rol = tr.rol
            AND mp.mesa_examen = ll.mesa_examen
            AND mp.mesa_examen = me.mesa_examen
            AND mp.propuesta = pr.propuesta
            AND e.codigo NOT IN ('04120','04130', '04140')
            and a.tipo_acta = 'N' 
	        and a.estado != 'B'
        ORDER BY
            pr.nombre, ll.fecha, me.nombre;`;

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

export const getActasExamenesDocentes = async (req, res) => {
    try {
        // 1. Cambiar search_path
        await coneccionDB.query("SET search_path = negocio");

        // 2. Ejecutar la consulta principal
        const sqlstr = `SELECT
            a.nro_acta, a.origen,
            ll.fecha AS fecha_examen, me.nombre,
            CONCAT(e.codigo, '- ', e.nombre) AS materia, a.fecha_cierre,
            pr.nombre AS nombre_propuesta,
            d.legajo, CONCAT(p.apellido, ', ', p.nombres) AS docente,
            tr.nombre AS rol,
            COALESCE((
                SELECT mdp_personas_contactos.email
                FROM mdp_personas_contactos
                WHERE
                    mdp_personas_contactos.persona = p.persona
                    AND contacto_tipo IN ('MP','MS','MI')
                ORDER BY contacto_tipo = 'MI' DESC, contacto_tipo = 'MP' DESC, contacto_tipo = 'MS' DESC
                LIMIT 1
            ), '') AS mail
        FROM
            negocio.sga_actas a,
            negocio.sga_elementos e,
            negocio.sga_llamados_mesa ll,
            negocio.sga_mesas_examen me,
            negocio.sga_docentes_mesa_llamado dm,
            negocio.sga_docentes d,
            negocio.mdp_personas p,
            negocio.sga_tribunal_roles tr,
            negocio.sga_mesas_examen_propuestas mp,
            negocio.sga_propuestas pr
        WHERE
           
             a.origen = 'E'
            AND a.llamado_mesa = ll.llamado_mesa
            AND ll.mesa_examen = me.mesa_examen
            AND me.elemento = e.elemento
            AND dm.llamado_mesa = ll.llamado_mesa
            AND d.docente = dm.docente
            AND dm.rol = (SELECT DISTINCT MIN(rol) FROM negocio.sga_docentes_mesa_llamado WHERE llamado_mesa = ll.llamado_mesa)
           --- AND dm.docente = (SELECT MIN(docente) FROM negocio.sga_docentes_mesa_llamado WHERE llamado_mesa = ll.llamado_mesa)
            AND d.persona = p.persona
            AND dm.rol = tr.rol
            AND mp.mesa_examen = ll.mesa_examen
            AND mp.mesa_examen = me.mesa_examen
            AND mp.propuesta = pr.propuesta
          ----  AND e.codigo NOT IN ('04120','04130', '04140')
          and ll.fecha > '2025-04-01'
                      and a.tipo_acta = 'N' 
	        and a.estado != 'B'
        ORDER BY
            pr.nombre, ll.fecha, me.nombre;`;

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


export const getMesasExamenesSinActas = async (req, res) => {
    try {
        // 1. Cambiar search_path
        await coneccionDB.query("SET search_path = negocio");

        // 2. Ejecutar la consulta principal
        const sqlstr = `SELECT
    -- Grupo 1
    sga_ubicaciones.ubicacion,
    sga_ubicaciones.nombre AS ubicacion_nombre,
    -- Grupo 2
    turno.anio_academico,
    sga_turnos_examen.turno_examen,
    '' || turno.anio_academico ||
    ' - Turno de Examen: ' || turno.nombre AS anio_y_turno,
    -- Grupo 3
    vw_actividades.elemento,
    '(' || vw_actividades.codigo || ') ' || vw_actividades.nombre AS actividad_codigo_y_nombre,

    -- Campos que se muestran en el reporte
    sga_mesas_examen.nombre AS nombre_mesa,
    sga_periodos.nombre AS llamado_nombre,
    
    -- Columna nueva solicitada
COALESCE(
    (
        SELECT ac.estado 
        FROM sga_actas ac 
        JOIN sga_comisiones c ON ac.comision = c.comision
        WHERE ac.origen = 'R' 
          AND c.elemento = sga_mesas_examen.elemento 
          AND c.ubicacion = sga_mesas_examen.ubicacion
        ORDER BY ac.comision DESC
        LIMIT 1
    ), 
    'SIN ACTA CURSADA'
) AS estado_acta_cursada,


	
    COALESCE(a.nro_acta, '') AS nro_acta,
    COALESCE(a.estado, 'SIN ACTA') AS estado_acta,
    sga_llamados_mesa.fecha,
    to_char(CAST(sga_llamados_mesa.hora_inicio AS TIME), 'HH24:MI') AS hora_inicio,
    (
        SELECT COUNT(1)
        FROM vw_insc_examen
        WHERE vw_insc_examen.llamado_mesa = sga_llamados_mesa.llamado_mesa
          AND vw_insc_examen.estado = 'P'
    ) AS insc_pendientes,
    (
        SELECT COUNT(1)
        FROM vw_insc_examen
        WHERE vw_insc_examen.llamado_mesa = sga_llamados_mesa.llamado_mesa
          AND vw_insc_examen.estado = 'A'
    ) AS insc_aceptadas,
    (
        SELECT COUNT(1)
        FROM vw_insc_examen
        WHERE vw_insc_examen.llamado_mesa = sga_llamados_mesa.llamado_mesa
    ) AS total_inscripciones,
    f_instancias_mesa_examen(sga_mesas_examen.mesa_examen) AS instancias,
    f_docentes_mesa_examen(sga_llamados_mesa.llamado_mesa) AS docentes

FROM
    sga_mesas_examen
    INNER JOIN sga_llamados_mesa ON sga_mesas_examen.mesa_examen = sga_llamados_mesa.mesa_examen
    INNER JOIN vw_actividades ON vw_actividades.elemento = sga_mesas_examen.elemento
    INNER JOIN sga_ubicaciones ON sga_mesas_examen.ubicacion = sga_ubicaciones.ubicacion
    INNER JOIN sga_llamados_turno ON sga_llamados_mesa.llamado = sga_llamados_turno.llamado
    INNER JOIN sga_periodos ON sga_llamados_turno.periodo = sga_periodos.periodo
    INNER JOIN sga_turnos_examen ON sga_turnos_examen.turno_examen = sga_llamados_turno.turno_examen
    INNER JOIN sga_periodos AS turno ON sga_turnos_examen.periodo = turno.periodo
    LEFT JOIN sga_actas a ON a.llamado_mesa = sga_llamados_mesa.llamado_mesa
    -- Join para obtener el estado del acta de cursada
    

WHERE
    sga_periodos.anio_academico > '2024'
    AND (a.estado IS NULL OR a.estado != 'C')
    AND (
        SELECT COUNT(1)
        FROM vw_insc_examen
        WHERE vw_insc_examen.llamado_mesa = sga_llamados_mesa.llamado_mesa
    ) > 0
    AND sga_periodos.nombre NOT LIKE '%INTEGRA%'
ORDER BY
    sga_llamados_mesa.fecha,
    anio_y_turno DESC,
    sga_ubicaciones.nombre,
    actividad_codigo_y_nombre,
    sga_periodos.nombre,
    sga_mesas_examen.nombre;`;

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

export const getControlActasyLibros = async (req, res) => {
    try {
        // 1. Cambiar search_path
        await coneccionDB.query("SET search_path = negocio");

        // 2. Ejecutar la consulta principal
        const sqlstr = `SELECT 
    a.id_acta,
	a.nro_acta, 
	af.folio, af.folio_fisico,
	lt.libro_tomo,
	lt.libro as id_libro,
	la.nro_libro,
	la.fecha_activacion as fecha_activacion
FROM 
    sga_actas AS a,
	sga_actas_folios as af,
	sga_libros_tomos as lt,
	sga_libros_actas as la

WHERE 
	a.id_acta = af.id_acta
	and lt.libro_tomo = af.libro_tomo
	and la.libro = lt.libro
	and a.origen = 'E'
and la.fecha_activacion > '2025-12-01'
order by
a.nro_acta desc;`;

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


