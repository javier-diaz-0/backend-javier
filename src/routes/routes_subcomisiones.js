import { getInscripcionesCursadas } from "../controllers/controller_subcomisiones.js";
import { getDatosAlumnoApp } from "../controllers/controller_subcomisiones.js";
import { getSubcomisionesByComision } from "../controllers/controller_subcomisiones.js";
import { getInscripcionesCursadasComisionByAlumno } from "../controllers/controller_subcomisiones.js";
import { insertInscripcionSubcomision } from "../controllers/controller_subcomisiones.js";
import { updateInscripcionSubcomision } from "../controllers/controller_subcomisiones.js";
import { getListadoAlumnosSubcomisiones } from "../controllers/controller_subcomisiones.js";
import { getListadoSubcomisionesAlumno} from "../controllers/controller_subcomisiones.js";

import { Router } from "express";

const router = Router();
router.get("/alumnoslogapp", getInscripcionesCursadas);
router.get('/alumnologapp',getDatosAlumnoApp)
router.get('/subcomisiones/:comision',getSubcomisionesByComision)
router.get('/inscripcionesalumno/:anioacademico/:alumno',getInscripcionesCursadasComisionByAlumno)
router.post('/inscripcionesalumno',insertInscripcionSubcomision)
router.put('/inscripcionesalumno',updateInscripcionSubcomision)
router.get('/listadosubcomision/:subcomision',getListadoAlumnosSubcomisiones)
router.get('/inscripcionesalumnosubcomisiones/:alumno',getListadoSubcomisionesAlumno)

export default router;