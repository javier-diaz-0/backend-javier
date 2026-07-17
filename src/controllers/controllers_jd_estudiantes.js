import coneccionDB from '../database.js';

export const getReinscriptos = async (req, res) => {
    try {
        // 1. Cambiar search_path
        await coneccionDB.query("SET search_path = negocio");

        // 2. Ejecutar la consulta principal
        const sqlstr = `

	SELECT 	sga_alumnos.legajo,
 mdp_personas.apellido,
	mdp_personas.nombres,	mdp_personas_sexo.descripcion as genero,
	---mdp_personas.pais_origen as pais_origen,
 to_char(mdp_personas.fecha_nacimiento,'DD/MM/YYYY') as fecha_nacimiento,
 mdp_nacionalidades.descripcion as nacionalidad,
					

---COALESCE(sga_docentes.legajo, '') as legajo_doc,
 
	---vw_localidades.pais as codigo_pais_procedencia,

	vw_localidades.pais_nombre as nombre_pais_procedencia,
	
---	vw_localidades.provincia as codigo_provincia_procedencia,

	vw_localidades.provincia_nombre as nombre_provincia_procedencia,

---	vw_localidades.localidad as codigo_localidad_procedencia,

	vw_localidades.localidad_nombre as nombre_localidad_procedencia,
 
	mdp_datos_personales.procedencia_calle || ' ' || procedencia_numero as direccion_procedencia,

	mdp_tipo_documento.desc_abreviada || ' ' || mdp_personas_documentos.nro_documento as documento,
		

COALESCE((SELECT mdp_personas_contactos.email
 FROM mdp_personas_contactos
 WHERE
	mdp_personas_contactos.persona = mdp_personas.persona 
	
	AND contacto_tipo IN ('MP','MS','MI')

	ORDER BY contacto_tipo = 'MP' DESC, contacto_tipo = 'MS' DESC, contacto_tipo = 'MI' DESC
	LIMIT 1),'') AS mail,


COALESCE((SELECT '(' || mdp_personas_contactos.telefono_codigo_area || ') ' || mdp_personas_contactos.telefono_numero
	FROM mdp_personas_contactos
	WHERE mdp_personas_contactos.persona = mdp_personas.persona
	AND contacto_tipo = 'C'
	LIMIT 1),'') AS telefono_celular,


COALESCE((SELECT'(' || mdp_personas_contactos.telefono_codigo_area || ') ' || mdp_personas_contactos.telefono_numero

	FROM mdp_personas_contactos
	WHERE mdp_personas_contactos.persona = mdp_personas.persona
	AND contacto_tipo = 'T'
	LIMIT 1),'') AS telefono_fijo,

 l.nombre as plan, ---sga_alumnos.regular, sga_alumnos.calidad, 

case when sga_alumnos.ubicacion = 1 then 'MZA'
when sga_alumnos.ubicacion = 2 then 'SRF'
when sga_alumnos.ubicacion = 3 then 'GA'
when sga_alumnos.ubicacion = 4 then 'ESTE'
end as ubicacion,

mdp_personas.fecha_nacimiento, pa.anio_academico as ingreso --- pa.situacion_asp,

 FROM mdp_personas 

LEFT JOIN mdp_datos_censales ON mdp_datos_censales.persona = mdp_personas.persona
					
LEFT JOIN mdp_datos_personales ON mdp_datos_personales.dato_censal =  mdp_datos_censales.dato_censal

LEFT JOIN mdp_personas_documentos ON mdp_personas.documento_principal = mdp_personas_documentos.documento
LEFT JOIN mdp_tipo_documento ON mdp_personas_documentos.tipo_documento = mdp_tipo_documento.tipo_documento
LEFT JOIN vw_localidades ON vw_localidades.localidad = mdp_datos_personales.procedencia_localidad
LEFT JOIN sga_docentes ON mdp_personas.persona = sga_docentes.persona,
	
mdp_personas_sexo,
					
mdp_nacionalidades,
sga_alumnos,
negocio.sga_propuestas c, negocio.sga_planes_versiones l, 
     negocio.sga_propuestas_aspira pa

WHERE mdp_personas.sexo = mdp_personas_sexo.sexo 
	AND
 mdp_personas.nacionalidad = mdp_nacionalidades.nacionalidad

	AND mdp_personas.persona = mdp_personas.persona

	AND mdp_personas.persona = sga_alumnos.persona
	AND sga_alumnos.persona = pa.persona
	AND pa.propuesta = sga_alumnos.propuesta
	
	---AND pa.anio_academico= '2023'

	and sga_alumnos.calidad = 'A' and
        sga_alumnos.alumno in ( select r.alumno from negocio.sga_reinscripciones r where r.alumno = sga_alumnos.alumno and r.anio_academico = 2025 )and
      c.propuesta = sga_alumnos.propuesta and
      l.plan_version = sga_alumnos.plan_version and 
      mdp_personas_documentos.persona = sga_alumnos.persona 
      and sga_alumnos.legajo is not NULL 
      and pa.situacion_asp != 4
	
ORDER BY
 mdp_personas.apellido,
 mdp_personas.nombres`;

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