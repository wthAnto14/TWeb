const mongoose = require('mongoose');

/**
 * Apre la connessione Mongoose a MongoDB locale.
 * In caso di errore registra il problema e termina il processo.
 * @returns {Promise<void>} Si risolve a connessione avvenuta.
 */
const connectDB = async () => {
    try {
        await mongoose.connect('mongodb://127.0.0.1:27017/tweb_anime_db');
        console.info('Connesso con successo a MongoDB.');
    } catch (err) {
        console.error('Errore di connessione a MongoDB:', err);
        process.exit(1);
    }
};

module.exports = connectDB;