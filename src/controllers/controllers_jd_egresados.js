import coneccionDB from '../database.js';

export const getEgresados = async (req, res) => {
    try {
        // 1. Cambiar search_path
        await coneccionDB.query("SET search_path = negocio");

        // 2. Ejecutar la consulta principal
        const sqlstr = `
select 
	a.legajo, ---a.alumno, pd.tipo_documento, 
	pd.nro_documento, ---a.persona, 
	p.apellido, p.nombres, p.sexo, 
	a.propuesta, pa.anio_academico, 
       (SELECT count(*) FROM negocio.sga_certificados_otorg AS c WHERE c.alumno=a.alumno) as egre, 
	   co.certificado, co.colacion, col.nombre as nombre_colacion, 
	   cer.nombre as nombre_certificado,

c.nombre_abreviado as carrera,
      --- l.nombre as plan, l.plan_version, a.regular, a.calidad, 
      a.ubicacion, p.fecha_nacimiento, 
       ---(select max(anio_academico) from negocio.sga_reinscripciones r where r.alumno = a.alumno) as ureins,
       co.promedio, co.promedio_sin_aplazos, pa.fecha_alta as fecha_ingreso,  co.fecha_egreso,



COALESCE((SELECT pc.email
 FROM mdp_personas_contactos pc
 WHERE
	pc.persona = p.persona 
	
	AND pc.contacto_tipo IN ('MP','MS','MI')

	ORDER BY pc.contacto_tipo = 'MI' DESC, pc.contacto_tipo = 'MP' DESC, pc.contacto_tipo = 'MS' DESC
	LIMIT 1),'') AS mail,


COALESCE((SELECT '(' || pc.telefono_codigo_area || ') ' || pc.telefono_numero
	FROM mdp_personas_contactos pc
	WHERE pc.persona = p.persona
	AND pc.contacto_tipo = 'C'
	LIMIT 1),'') AS telefono_celular,


COALESCE((SELECT'(' || pc.telefono_codigo_area || ') ' || pc.telefono_numero

	FROM mdp_personas_contactos pc
	WHERE pc.persona = p.persona
	AND pc.contacto_tipo = 'T'
	LIMIT 1),'') AS telefono_fijo



from 
	negocio.sga_alumnos a, negocio.mdp_personas p, negocio.sga_propuestas c, negocio.sga_planes_versiones l, 
	negocio.mdp_personas_documentos pd,
	negocio.sga_propuestas_aspira pa,
	negocio.sga_certificados_otorg co,
	negocio.sga_colaciones col,
	negocio.sga_certificados cer

where a.legajo is not NULL and
      p.persona = a.persona and
      p.persona = pa.persona and
      a.propuesta = pa.propuesta and
      c.propuesta = a.propuesta and
      l.plan_version = a.plan_version and 
      pd.persona = a.persona and 
	  co.colacion = col.colacion and
	  co.certificado = cer.certificado and
      pd.tipo_documento = (select min(tipo_documento) from negocio.mdp_personas_documentos d where d.persona = a.persona ) 
      ---and a.propuesta = 6
      and (SELECT count(*) FROM negocio.sga_certificados_otorg AS c WHERE c.alumno=a.alumno) != 0
      and co.persona = p.persona and co.alumno = a.alumno
      and co.fecha_egreso > '2020-09-30'
      ----and co.fecha_egreso < '2022-10-01'
	  and pa.situacion_asp != 4
	 --- AND co.colacion = 17
	 --- and cer.nombre not like 'Trayecto%'

order by co.fecha_egreso desc, a.legajo

	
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