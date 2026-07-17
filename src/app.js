import cors from 'cors';
import express from 'express';
import dotenv from 'dotenv'
import routes_jd from './routes/routes_jd.js';
import routes_subcomisiones from './routes/routes_subcomisiones.js'

console.log("Iniciando")

dotenv.config()

const PORT = process.env.PORTSERVER || 3000

const app = express();

app.use(cors());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/jd', routes_jd);
app.use('/subcomisiones', routes_subcomisiones)

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
