const mongoose = require('mongoose');

/**
 * Apre la connessione Mongoose a MongoDB locale senza modificare gli indici.
 * `autoIndex: false` impedisce a Mongoose di creare automaticamente gli
 * indici dichiarati negli schemi: gli indici già presenti nel database
 * restano invariati e continuano a essere usati dalle query.
 * In caso di errore registra il problema e termina il processo.
 * @returns {Promise<void>} Si risolve a connessione avvenuta.
 */
const connectDB = async () => {
    try {
        await mongoose.connect('mongodb://127.0.0.1:27017/tweb_anime_db', { autoIndex: false });
        console.info('Connesso con successo a MongoDB.');
    } catch (err) {
        console.error('Errore di connessione a MongoDB:', err);
        process.exit(1);
    }
};

module.exports = connectDB;