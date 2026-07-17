import coneccionDB from '../database.js';

export const getAspirantesIngreso = async (req, res) => {
    try {
        // 1. Cambiar search_path
        await coneccionDB.query("SET search_path = negocio");

        // 2. Ejecutar la consulta principal
        const sqlstr = `select a.legajo, a.alumno, a.persona, 

(select count(*) from negocio.sga_requisitos_presentados rp where rp.persona = p.persona and p.persona = a.persona ) as req,

pd.tipo_documento, pd.nro_documento, p.apellido, p.nombres, p.sexo, pa.situacion_asp, sa.nombre, ti.nombre, 
       (select pc.email from negocio.mdp_personas_contactos pc where pc.persona = a.persona  and pc.contacto_tipo = 'MP' ),
       (SELECT count(*) FROM negocio.sga_certificados_otorg AS c WHERE c.alumno=a.alumno) as egre, c.nombre_abreviado as carrera,
       l.nombre as plan, a.plan_version, a.regular, a.calidad, a.ubicacion, p.fecha_nacimiento, pa.anio_academico as ingreso, pa.fecha_inscripcion, 
       (select max(anio_academico) from negocio.sga_reinscripciones r where r.alumno = a.alumno) as ureins,
       (select count(*) from negocio.vw_hist_academica h where h.alumno=a.alumno and h.resultado='A' and h.origen!='R' ) as aprob,
       p.usuario 

from negocio.sga_alumnos a, negocio.mdp_personas p, negocio.sga_propuestas c, negocio.sga_planes_versiones l, negocio.mdp_personas_documentos pd,
     negocio.sga_propuestas_aspira pa, negocio.sga_tipos_ingreso ti, negocio.sga_situacion_aspirante sa

where a.legajo is  NULL and
      a.propuesta in (1,2,3,4,5,6,7,8) and
      ---pa.tipo_ingreso in (1,3) and
      p.persona = a.persona and
      pa.persona = a.persona and pa.propuesta = a.propuesta and 
      c.propuesta = a.propuesta and
      l.plan_version = a.plan_version and 
      pd.persona = a.persona and pd.tipo_documento = (select min(tipo_documento) from negocio.mdp_personas_documentos d where d.persona = a.persona )
     and pa.anio_academico in ('2027') 
     and ti.tipo_ingreso = pa.tipo_ingreso
     ---and pa.tipo_ingreso != 1
    and pa.fecha_inscripcion > '2025-08-30'
     ---and a.calidad = 'A'
     ---and a.ubicacion = 2	
---and a.propuesta = 6
and pa.situacion_asp = sa.situacion_asp

--- order by req

order by p.apellido, p.nombres;`;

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

export const getDocentesPlan = async (req, res) => {
    try {
        // 1. Cambiar search_path
        await coneccionDB.query("SET search_path = negocio");

        // 2. Ejecutar la consulta principal
        const sqlstr = `SELECT 
	---d.*, p.*, dr.*, pd.*, c.*, cd.*, ca.*, e.*, db.*, ep.*, er.*, pv.*, pl.*,
	pr.nombre as propuesta, ---pl.propuesta,
	ep.anio_de_cursada as anio, 


	---pe.nombre,

	COALESCE ((SELECT pe.nombre 
		FROM negocio.sga_periodos_genericos pe
		     ---negocio.sga_elementos_plan ep
		WHERE ep.periodo_de_cursada = pe.periodo_generico 
			---and pe.periodo_generico in (1,2,3,10,11,12,13 )
			----and ep.periodo_de_cursada in (1,2,3,10,11,12,13 )
			---and ep.plan_version = pv.plan_version 
			  order by pe.periodo_generico = 1 DESC,
				pe.periodo_generico = 2 DESC,
				pe.periodo_generico = 3 DESC,
				pe.periodo_generico = 10 DESC,
				pe.periodo_generico = 11 DESC,
				pe.periodo_generico = 12 DESC,
				pe.periodo_generico = 13 DESC
			LIMIT 1), 'Electiva') as cuatrimestre,
	
	e.codigo as codigo, e.nombre as enombre,
	d.legajo, 
	---d.persona, 
	p.apellido, p.nombres, ---p.sexo, ---p.fecha_nacimiento, pd.tipo_documento, 
	pd.nro_documento, ---cd.responsabilidad, 
	db.nombre as dbnombre, ---ca.elemento, 

	COALESCE ((select pc.email 
		from negocio.mdp_personas_contactos pc 
		where pc.persona = p.persona 
			and pc.contacto_tipo in ('MP' , 'MS', 'MI' )
		order by  pc.contacto_tipo = 'MI' DESC,
			pc.contacto_tipo = 'MP' DESC,
			pc.contacto_tipo = 'MS' DESC
			LIMIT 1), '') as mail_en_siu,

		COALESCE((SELECT '(' || pc.telefono_codigo_area || ') ' || pc.telefono_numero
	FROM negocio.mdp_personas_contactos pc
	WHERE pc.persona = p.persona
	AND pc.contacto_tipo = 'C'
	LIMIT 1),'') AS telefono_celular


FROM
	negocio.sga_docentes d, 
	negocio.mdp_personas p, 
	negocio.sga_docentes_resp dr, 
	negocio.mdp_personas_documentos pd, 
	negocio.sga_catedras c, 
	negocio.sga_catedras_docentes cd, 
	negocio.sga_catedras_actividades ca, 
	negocio.sga_elementos e, 
	negocio.sga_docentes_responsabilidades db, 
	negocio.sga_elementos_plan ep, 
	negocio.sga_elementos_revision er,
	negocio.sga_planes_versiones pv,
	negocio.sga_planes pl,
	---negocio.sga_periodos_genericos pe,
	negocio.sga_propuestas pr

where 
	p.persona=d.persona 
	and pl.plan = pv.plan
	and dr.docente = d.docente 
	and pd.persona = d.persona 
	and pd.tipo_documento = (select min(tipo_documento) from negocio.mdp_personas_documentos d where d.persona = p.persona ) 
        and c.catedra = cd.catedra
        and cd.docente = d.docente 
        and cd.docente = dr.docente
	and db.responsabilidad = cd.responsabilidad
	---and cd.responsabilidad = (select distinct min(responsabilidad) from negocio.sga_catedras_docentes cd where c.catedra = cd.catedra)
	---where cd.docente = d.docente) --- and cd.docente = d.docente and c.catedra = cd.catedra) 
	and ca.catedra = c.catedra
	and ca.elemento = e.elemento
	and d.estado != 'B'
	and db.responsabilidad = dr.responsabilidad
	and ep.elemento_revision = er.elemento_revision
	and ep.plan_version = pv.plan_version
	and er.elemento = e.elemento
	and ep.plan_version = pv.plan_version
	and pv.estado = 'V'
	---and pv.plan_version in (51,50,49,59, 67, 66, 65)
	---and e.codigo in ('04124', '04134', '04144', '04221', '04224', '04324', '04421', '04721')
	and pl.propuesta !=4  ---4 es vocacional
	and e.codigo not like '%03%' --- 03 son las del plan 98
	and pv.nombre not like '%Transición%'
	and ca.estado != 'B'
	---and (pe.periodo_generico = ep.periodo_de_cursada) 
	---and ep.periodo_de_cursada in (1,2,3,10,11,12,13 )
	and pl.propuesta = pr.propuesta
	---and d.legajo = '30646'
	and cd.estado != 'B'
	---and pl.propuesta = 8
	---and e.codigo in ('04423', '04433', '04751', '01175', '01176', '01274', '01374', '01476', '01478')
	---and (db.nombre = 'Titular' or db.nombre = 'Asociado' or db.nombre = 'Adjunto')

order by pl.propuesta, ep.anio_de_cursada, cuatrimestre, 
	e.codigo, dr.responsabilidad`;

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


export const getAspirantesIngresoLGTO = async (req, res) => {
    try {
        // 1. Cambiar search_path
        await coneccionDB.query("SET search_path = negocio");

        // 2. Ejecutar la consulta principal
        const sqlstr = `
SELECT DISTINCT 
    a.persona AS id_persona, 
    pd.nro_documento, 
    p.apellido, 
    p.nombres, 
    p.sexo, 
    sa.nombre AS tipo_ingreso, 
    (SELECT COUNT(*) FROM negocio.sga_certificados_otorg AS c WHERE c.alumno = a.alumno) AS egre, 
    c.nombre_abreviado AS carrera,
    l.nombre AS plan,

    -- CORRECCIÓN APLICADA: Se corrigió el nombre de la columna a 'dato_estudio' según el diccionario físico
    COALESCE(
        (SELECT cs.nombre 
         FROM negocio.sga_colegios_secundarios cs
         INNER JOIN negocio.mdp_datos_estudios de ON de.colegio = cs.colegio
         WHERE de.persona = p.persona
         ORDER BY de.nivel_estudio DESC, de.dato_estudio DESC 
         LIMIT 1
        ), ''
    ) AS colegio_secundario,

    COALESCE(
        (SELECT de.institucion_otra 
         FROM negocio.mdp_datos_estudios de
         WHERE de.persona = p.persona 
           AND de.nivel_estudio > 3
         ORDER BY de.institucion_otra DESC 
         LIMIT 1
        ), 
        'Valor_por_defecto'
    ) AS institucion_superior,

    COALESCE(
        (SELECT de.titulo_otro 
         FROM negocio.mdp_datos_estudios de
         WHERE de.persona = p.persona 
           AND de.nivel_estudio > 3
         ORDER BY de.institucion_otra DESC 
         LIMIT 1
        ), 
        'Valor_por_defecto'
    ) AS titulo_superior,

    COALESCE(
        (SELECT vw.provincia_nombre 
         FROM vw_personas_1 vw 
         WHERE vw.persona = p.persona 
         ORDER BY vw.tipo_documento ASC 
         LIMIT 1
        ), ''
    ) AS provincia_nacimiento,

    COALESCE(
        (SELECT pro.nombre
         FROM negocio.mdp_datos_censales dc
         INNER JOIN negocio.mdp_datos_personales mdp ON dc.dato_censal = mdp.dato_censal
         INNER JOIN negocio.mug_localidades loc ON loc.localidad = mdp.periodo_lectivo_localidad
         INNER JOIN negocio.mug_dptos_partidos dpar ON loc.dpto_partido = dpar.dpto_partido
         INNER JOIN negocio.mug_provincias pro ON dpar.provincia = pro.provincia
         WHERE dc.persona = p.persona 
           AND dc.fecha_actualizacion = (
               SELECT MAX(c.fecha_actualizacion) 
               FROM negocio.mdp_datos_censales c
               WHERE c.persona = p.persona
           )
         ORDER BY dc.dato_censal DESC 
         LIMIT 1
        ), ''
    ) AS provincia_ciclo_lectivo,

    COALESCE(
        (SELECT mdp_personas_contactos.email
         FROM mdp_personas_contactos
         WHERE mdp_personas_contactos.persona = p.persona 
           AND contacto_tipo IN ('MP', 'MS', 'MI')
         ORDER BY (contacto_tipo = 'MI') DESC, (contacto_tipo = 'MP') DESC, (contacto_tipo = 'MS') DESC  
         LIMIT 1
        ),''
    ) AS mail,

    COALESCE(
        (SELECT '(' || mdp_personas_contactos.telefono_codigo_area || ') ' || mdp_personas_contactos.telefono_numero
         FROM mdp_personas_contactos
         WHERE mdp_personas_contactos.persona = p.persona 
           AND contacto_tipo = 'C'
         LIMIT 1
        ),''
    ) AS telefono_celular,
       
    a.ubicacion, 
    p.fecha_nacimiento, 
    pa.anio_academico AS ingreso, 
    pa.fecha_inscripcion, 

    (
        SELECT (SELECT COUNT(*) FROM negocio.sga_requisitos_digitales_draft rp WHERE rp.persona = p.persona) +
               (SELECT COUNT(*) FROM negocio.sga_requisitos_presentados rpp WHERE rpp.persona = p.persona)
    ) AS requisitos_totales,

    -- Requisitos de ingreso
    CASE 
        WHEN EXISTS (SELECT 1 FROM negocio.sga_requisitos_presentados rp WHERE rp.persona = pa.persona AND rp.requisito = 1021) THEN 'ACEPTADO'
        WHEN EXISTS (SELECT 1 FROM negocio.sga_requisitos_digitales_draft rpd WHERE rpd.persona = pa.persona AND rpd.requisito = 1021) THEN 'DRAFT'
        ELSE 'SIN PRESENTAR'
    END AS dni_estado,

    CASE 
        WHEN EXISTS (SELECT 1 FROM negocio.sga_requisitos_presentados rp WHERE rp.persona = pa.persona AND rp.requisito = 1023) THEN 'ACEPTADO'
        WHEN EXISTS (SELECT 1 FROM negocio.sga_requisitos_digitales_draft rpd WHERE rpd.persona = pa.persona AND rpd.requisito = 1023) THEN 'DRAFT'
        ELSE 'SIN PRESENTAR'
    END AS part_nac_estado,

    CASE 
        WHEN EXISTS (SELECT 1 FROM negocio.sga_requisitos_presentados rp WHERE rp.persona = pa.persona AND rp.requisito = 1022) THEN 'ACEPTADO'
        WHEN EXISTS (SELECT 1 FROM negocio.sga_requisitos_digitales_draft rpd WHERE rpd.persona = pa.persona AND rpd.requisito = 1022) THEN 'DRAFT'
        ELSE 'SIN PRESENTAR'
    END AS foto_estado,

    CASE 
        WHEN EXISTS (SELECT 1 FROM negocio.sga_requisitos_presentados rp WHERE rp.persona = pa.persona AND rp.requisito = 1026) THEN 'ACEPTADO'
        WHEN EXISTS (SELECT 1 FROM negocio.sga_requisitos_digitales_draft rpd WHERE rpd.persona = pa.persona AND rpd.requisito = 1026) THEN 'DRAFT'
        ELSE 'SIN PRESENTAR'
    END AS cuil_estado,

    CASE 
        WHEN EXISTS (SELECT 1 FROM negocio.sga_requisitos_presentados rp WHERE rp.persona = pa.persona AND rp.requisito = 1024) THEN 'ACEPTADO'
        WHEN EXISTS (SELECT 1 FROM negocio.sga_requisitos_digitales_draft rpd WHERE rpd.persona = pa.persona AND rpd.requisito = 1024) THEN 'DRAFT'
        ELSE 'SIN PRESENTAR'
    END AS cer_def_egreso_secundario_estado,

    CASE 
        WHEN EXISTS (SELECT 1 FROM negocio.sga_requisitos_presentados rp WHERE rp.persona = pa.persona AND rp.requisito = 1019) THEN 'ACEPTADO'
        WHEN EXISTS (SELECT 1 FROM negocio.sga_requisitos_digitales_draft rpd WHERE rpd.persona = pa.persona AND rpd.requisito = 1019) THEN 'DRAFT'
        ELSE 'SIN PRESENTAR'
    END AS cer_terciario_egreso_estado,

    CASE 
        WHEN EXISTS (SELECT 1 FROM negocio.sga_requisitos_presentados rp WHERE rp.persona = pa.persona AND rp.requisito = 1025) THEN 'ACEPTADO'
        WHEN EXISTS (SELECT 1 FROM negocio.sga_requisitos_digitales_draft rpd WHERE rpd.persona = pa.persona AND rpd.requisito = 1025) THEN 'DRAFT'
        ELSE 'SIN PRESENTAR'
    END AS cert_salud_estado

FROM negocio.sga_alumnos a
INNER JOIN negocio.mdp_personas p ON p.persona = a.persona
INNER JOIN negocio.sga_propuestas c ON c.propuesta = a.propuesta
INNER JOIN negocio.sga_planes_versiones l ON l.plan_version = a.plan_version
INNER JOIN negocio.sga_propuestas_aspira pa ON pa.persona = a.persona AND pa.propuesta = a.propuesta
INNER JOIN negocio.sga_tipos_ingreso ti ON ti.tipo_ingreso = pa.tipo_ingreso
INNER JOIN negocio.sga_situacion_aspirante sa ON pa.situacion_asp = sa.situacion_asp
INNER JOIN negocio.mdp_personas_documentos pd ON pd.persona = a.persona

WHERE a.legajo IS NULL 
  AND a.propuesta IN (9) 
  AND pd.tipo_documento = (
      SELECT MIN(d.tipo_documento) 
      FROM negocio.mdp_personas_documentos d 
      WHERE d.persona = a.persona
  )
  AND pa.fecha_inscripcion > '2026-04-01'

ORDER BY p.apellido, p.nombres;`;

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