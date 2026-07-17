import coneccionDB from '../database.js';

export const getDocentesPlan = async (req, res) => {
    try {
        // 1. Cambiar search_path
        await coneccionDB.query("SET search_path = negocio");

        // 2. Ejecutar la consulta principal
        const sqlstr = 
		`
SELECT 
	---d.*, p.*, dr.*, pd.*, c.*, cd.*, ca.*, e.*, db.*, ep.*, er.*, pv.*, pl.*,
	pr.nombre as carrera, ---pl.propuesta,
	ep.anio_de_cursada, 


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
	
	e.codigo, e.nombre as materia, pl.nombre, 
	d.docente as id_docente, d.legajo, 
	---d.persona, 
	p.apellido, p.nombres, ---p.sexo, ---p.fecha_nacimiento, pd.tipo_documento, 
	pd.nro_documento, ---cd.responsabilidad, 
	db.nombre as cargo, ---ca.elemento, 

	COALESCE ((select pc.email 
		from negocio.mdp_personas_contactos pc 
		where pc.persona = p.persona 
			and pc.contacto_tipo in ('MP' , 'MS', 'MI' )
		order by  pc.contacto_tipo = 'MI' DESC,
			pc.contacto_tipo = 'MP' DESC,
			pc.contacto_tipo = 'MS' DESC
			LIMIT 1), '') as mail_en_siu,

COALESCE(
    (
        SELECT 
            '(' || COALESCE(pc.telefono_codigo_area, '') || ') ' || COALESCE(pc.telefono_numero, '')
        FROM 
            negocio.mdp_personas_contactos pc
        WHERE 
            pc.persona = p.persona
            AND pc.contacto_tipo = 'C'
            -- **AÑADIR:** Filtra registros donde al menos una parte del teléfono no sea nula.
            AND (pc.telefono_codigo_area IS NOT NULL OR pc.telefono_numero IS NOT NULL) 
        LIMIT 1
    )
, '') AS telefono_celular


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
	and pv.estado in ( 'A', 'V')
	---and pv.plan_version in (51,50,49,59, 67, 66, 65)
	---and e.codigo in ('04124', '04134', '04144', '04221', '04224', '04324', '04421', '04721')
	and pl.propuesta !=4  ---4 es vocacional
	---and e.codigo not like '%03%' --- 03 son las del plan 98
	and pv.nombre not like '%Transición%'
	and ca.estado != 'B'
	---and (pe.periodo_generico = ep.periodo_de_cursada) 
	---and ep.periodo_de_cursada in (1,2,3,10,11,12,13 )
	and pl.propuesta = pr.propuesta
	---and d.legajo = '30646'
	and cd.estado != 'B'
	---and pl.propuesta = 8
	---and e.codigo in ('02470') ---, '04433', '04751', '01175', '01176', '01274', '01374', '01476', '01478')
	---and (db.nombre = 'Titular' or db.nombre = 'Asociado' or db.nombre = 'Adjunto')
---and p.apellido = 'ESNAOLA'
order by pl.propuesta, ep.anio_de_cursada, cuatrimestre, 
	e.codigo, dr.responsabilidad
	`;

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