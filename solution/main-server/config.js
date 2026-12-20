/**
 * Configurazione del Main Server da variabili d'ambiente.
 * I valori predefiniti riproducono l'avvio locale documentato nel README,
 * cosi' il sistema parte senza configurazione aggiuntiva sulla macchina
 * dello studente o del docente; porte e origini diverse si impostano
 * senza modificare il codice.
 */
const POSTGRES_API_URL = (process.env.POSTGRES_API_URL || 'http://127.0.0.1:8080').replace(/\/$/, '');
const MONGO_API_URL = (process.env.MONGO_API_URL || 'http://127.0.0.1:3001').replace(/\/$/, '');
const CORS_ORIGINS = (process.env.CORS_ORIGINS || 'http://localhost:3000,http://127.0.0.1:3000')
    .split(',').map((origin) => origin.trim()).filter(Boolean);

module.exports = { POSTGRES_API_URL, MONGO_API_URL, CORS_ORIGINS };
