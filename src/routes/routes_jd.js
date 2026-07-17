///DOCENTES
import {
  getDocentesPlan,
  
} from "../controllers/controllers_jd_docentes.js";



///ESTUDIANTES
import {
  getReinscriptos,
  
} from "../controllers/controllers_jd_estudiantes.js";

///HISTORIA_ACADEMICA
import {
  getHistoriaAcademica,
  
} from "../controllers/controllers_jd_haestudiante.js";

///CURSADAS
import {
  getActasCursadas,
  getTotalInscripciones,
  
} from "../controllers/controllers_jd_cursadas.js";



///EXAMENES
import {

  getActasDocentes,
  getActasExamenesDocentes,
  getMesasExamenesSinActas,
  getControlActasyLibros,
 
} from "../controllers/controllers_jd_examenes.js";



///INGRESO
import {

  getAspirantesIngreso,
  getAspirantesIngresoLGTO,
 
} from "../controllers/controllers_jd_ingreso.js";



///EGRESO
import {

  getEgresados,
 
} from "../controllers/controllers_jd_egresados.js";


import { Router } from "express";



///RUTAS
const router = Router();
router.get("/actas-docentes", getActasDocentes);
router.get("/aspirantes-ingreso", getAspirantesIngreso);
router.get("/docentes-planes", getDocentesPlan);
router.get("/reinscriptos", getReinscriptos);
router.get("/actas-cursadas", getActasCursadas);
router.get("/actas-examenes", getActasExamenesDocentes);
router.get("/mesas-sin-actas", getMesasExamenesSinActas);
router.get("/haestudiantes/:legajo", getHistoriaAcademica);
router.get("/cursadas/total-inscriptos",getTotalInscripciones);
router.get("/examenes/librosyactas", getControlActasyLibros);
router.get("/egresados", getEgresados);
router.get("/ingresolgto", getAspirantesIngresoLGTO);

export default router;