import coneccionDB from "../database.js";

export const getInscripcionesCursadas = async (req, res) => {
    try {
        await coneccionDB.query("SET search_path = negocio")

        const sqlstr = `SELECT 
      sic.inscripcion,
      sic.alumno,
      sic.comision,
      sc.elemento,
      se.codigo,
      se.nombre,
      sc.periodo_lectivo,
      sc.turno,
      spl.periodo,
      sp.periodo_generico,
      sp.nombre AS nombre_periodo,
      sp.anio_academico,
      sic.estado
    FROM negocio.sga_insc_cursada sic
    INNER JOIN negocio.sga_comisiones sc 
      ON sc.comision = sic.comision
    INNER JOIN negocio.sga_periodos_lectivos spl 
      ON spl.periodo_lectivo = sc.periodo_lectivo
    INNER JOIN negocio.sga_periodos sp 
      ON sp.periodo = spl.periodo
    INNER JOIN negocio.sga_elementos se 
      ON se.elemento = sc.elemento
   
    WHERE sp.anio_academico=$1 AND sic.alumno = $2 and sc.periodo_lectivo in (566, 567, 568, 569)` 

        const resu = coneccionDB.query(sqlstr)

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
}

//verificar alumno

export const getDatosAlumnoApp = async (req, res) => {
  const { documento } = req.query; // <-- antes era req.body

  if (!documento) {
    return res.status(400).send({ message: "Falta documento" });
  }

  const hoy = new Date();
  const anioActual = hoy.getFullYear();

  const fechaInicio = new Date(`${anioActual}-02-10`);
  const fechaFin = new Date(`${anioActual}-06-01`);

  const enRango = hoy >= fechaInicio && hoy <= fechaFin;

  let whereClause = `
    ${enRango ? "" : "not legajo isnull and"}
    mpc.contacto_tipo = 'MP'
    and sa.calidad='A'
    and mpd.nro_documento = '${documento}'
  `;

  try {
    const sqlQry = `select distinct left(usuario,3) as claustro, sa.ubicacion, sa.propuesta, sa.legajo, sa.calidad,
      mpd.nro_documento, apellido, nombres, mpc.email, sa.alumno
      from negocio.mdp_personas mp
      inner join negocio.mdp_personas_documentos mpd on mpd.documento = mp.documento_principal
      inner join negocio.mdp_personas_contactos mpc on mpc.persona = mp.persona
      inner join negocio.sga_alumnos sa on sa.persona= mp.persona
      where ${whereClause}`;

    const result = await coneccionDB.query(sqlQry);

    if (result.rows.length > 0) return res.status(200).send(result.rows);
    return res.status(404).send({ message: "No existe Alumno" });
  } catch (error) {
    return res.status(500).send({ message: "se produjo un error" });
  }
};

///fin

// Obtener inscripciones de un alumno
export const getInscripcionesCursadasComisionByAlumno = async (req, res) => {
  const { anioacademico,alumno } = req.params;

  const sql = `
    SELECT 
      sic.inscripcion,
      sic.alumno,
      sic.comision,
      sc.elemento,
      se.codigo,
      se.nombre,
      sc.periodo_lectivo,
      sc.turno,
      spl.periodo,
      sp.periodo_generico,
      sp.nombre AS nombre_periodo,
      sp.anio_academico,
      sic.estado
    FROM negocio.sga_insc_cursada sic
    INNER JOIN negocio.sga_comisiones sc 
      ON sc.comision = sic.comision
    INNER JOIN negocio.sga_periodos_lectivos spl 
      ON spl.periodo_lectivo = sc.periodo_lectivo
    INNER JOIN negocio.sga_periodos sp 
      ON sp.periodo = spl.periodo
    INNER JOIN negocio.sga_elementos se 
      ON se.elemento = sc.elemento
    WHERE sp.anio_academico=$1 AND sic.alumno = $2 and sic.estado in ('P', 'A') AND periodo_generico in (1,2,10) ----ACA CORRESPONDE MODIFICAR
  `;

  try {
    const { rows } = await coneccionDB.query(sql, [anioacademico,alumno]);
    res.json(rows);
  } catch (error) {
    console.error('Error al obtener inscripciones:', error);
    res.status(500).json({ error: 'Error al obtener las inscripciones' });
  }
};
//fin

///subcomisiones

export const getSubcomisionesByComision = async (req, res) => {
    const { comision } = req.params;
  
    const sql = `
      SELECT 
        subcomision, 
        nombre,
        cupo
      FROM negocio.sga_subcomisiones
      WHERE comision = $1
    `;
  
    try {
      const { rows } = await coneccionDB.query(sql, [comision]);
      res.json(rows);
    } catch (error) {
      console.error('Error al obtener subcomisiones:', error);
      res.status(500).json({ error: 'Error al obtener subcomisiones' });
    }
  };

//fin

//insertar inscripcion

  export const insertInscripcionSubcomision=async (req, res) => {

    const { inscripcion, subcomision } = req.body;
    if (!inscripcion || !subcomision) {
      return res.status(400).json({ error: 'Faltan datos: inscripcion o subcomision' });
    }
    try {
      await coneccionDB.query('BEGIN');
      await coneccionDB.query('DELETE FROM fce_per.sga_insc_subcomision WHERE inscripcion = $1', [inscripcion]);
      const { rows } = await coneccionDB.query(
        'INSERT INTO fce_per.sga_insc_subcomision (inscripcion, subcomision) VALUES ($1, $2) RETURNING *',
        [inscripcion, subcomision]
      );
      await coneccionDB.query('COMMIT');
      res.status(201).json(rows[0]);
    } catch (error) {
      await coneccionDB.query('ROLLBACK');
      console.error('Error al insertar inscripción en subcomisión:', error);
      res.status(500).json({ error: 'Error al insertar inscripción en subcomisión', details: error.message });
    }

  }

//fin
  //actualizar inscripc
  export const updateInscripcionSubcomision=async (req, res) => {   

    const { inscripcion, subcomision } = req.body;    
    if (!inscripcion || !subcomision) {
      return res.status(400).json({ error: 'Faltan datos: inscripcion o subcomision' });
    } 
    const sql = `
      UPDATE fce_per.sga_insc_subcomision  SET subcomision= $2, inscripcion_fecha = NOW()  WHERE inscripcion = $1
      RETURNING *
    `;  
    try {
      const { rows } = await coneccionDB.query(sql, [inscripcion, subcomision]);
      if (rows.length === 0) {
        return res.status(404).json({ error: 'Inscripción no encontrada para actualizar' });
      }
      res.status(201).json(rows[0]);
    } catch (error) {
      console.error('Error al Modificar inscripción en subcomisión:', error);
      res.status(500).json({ error: 'Error al Modificar inscripción en subcomisión', details: error.message });
    }   
  
  }

  //fin
    //listado alumnos subcomisiones
  export const getListadoAlumnosSubcomisiones = async (req, res) => {
    const { subcomision } = req.params;

    const sql = `
    select isc.inscripcion,ss.comision,sc.nombre as ncomi , isc.subcomision, ss.nombre as nsubcomi ,isc.inscripcion_fecha, sic.alumno, mp.apellido,mp.nombres   from fce_per.sga_insc_subcomision isc
inner join negocio.sga_subcomisiones ss on ss.subcomision = isc.subcomision 
inner join negocio.sga_comisiones sc on sc.comision=ss.comision 
inner join negocio.sga_insc_cursada sic on sic.inscripcion =isc.inscripcion 
inner join negocio.sga_alumnos sa on sa.alumno = sic.alumno 
inner join negocio.mdp_personas mp on mp.persona=sa.persona
    where isc.subcomision =$1
    `;

    try {
      const result = await coneccionDB.query(sql, [subcomision]);
      res.json(result.rows);
    } catch (error) {
      console.error('Error al obtener el listado de subcomisiones:', error);
      res.status(500).json({ error: 'Error al obtener el listado de subcomisiones' });
    }
  };
///fin

    //listado alumnos subcomisiones
    export const getListadoSubcomisionesAlumno = async (req, res) => {
      const { alumno } = req.params;
  
      const sql = `
       select isc.inscripcion,ss.comision,sc.nombre,ss.nombre , isc.subcomision, isc.inscripcion_fecha, ss.nombre, sic.alumno  from fce_per.sga_insc_subcomision isc
      inner join negocio.sga_subcomisiones ss on ss.subcomision = isc.subcomision 
      inner join negocio.sga_comisiones sc on sc.comision=ss.comision 
      inner join negocio.sga_insc_cursada sic on sic.inscripcion =isc.inscripcion 
      inner join negocio.sga_alumnos sa on sa.alumno = sic.alumno 
     
      where sic.alumno =$1
      `;
  
      try {
        const result = await coneccionDB.query(sql, [alumno]);
        res.json(result.rows);
      } catch (error) {
        console.error('Error al obtener el listado de subcomisiones:', error);
        res.status(500).json({ error: 'Error al obtener el listado de subcomisiones' });
      }
    };