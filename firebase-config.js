// ==================== CONFIGURAÇÃO DO FIREBASE ====================
// SEUS DADOS REAIS DO FIREBASE
const firebaseConfig = {
    apiKey: "AIzaSyBrVPUdwH93HZRBdMRg5-8AdAHL5JGWP3c",
    authDomain: "reservasprojetor.firebaseapp.com",
    projectId: "reservasprojetor",
    storageBucket: "reservasprojetor.firebasestorage.app",
    messagingSenderId: "207086091246",
    appId: "1:207086091246:web:073d42f9c3e0203a6c2cff",
    measurementId: "G-J9WQ2QEEDH"
};

// Inicializar Firebase (versão compat)
firebase.initializeApp(firebaseConfig);

// O objeto db estará disponível GLOBALMENTE
const db = firebase.firestore();

console.log('✅ Firebase configurado com sucesso!');