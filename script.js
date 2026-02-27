// ==================== CONFIGURAÇÕES ====================
const HORARIOS = [
    { id: 1, descricao: '07:35 - 08:25' },
    { id: 2, descricao: '08:25 - 09:10' },
    { id: 3, descricao: '09:30 - 10:20' },
    { id: 4, descricao: '10:20 - 11:10' },
    { id: 5, descricao: '11:10 - 12:00' },
    { id: 6, descricao: '13:30 - 14:20' },
    { id: 7, descricao: '14:20 - 15:05' },
    { id: 8, descricao: '15:20 - 16:10' },
    { id: 9, descricao: '16:10 - 17:00' }
];

const PROJETORES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

// ==================== ESTADO GLOBAL ====================
let reservas = [];
let ultimaAtualizacao = 0;              // ← ADICIONE ESTA LINHA
const TEMPO_CACHE = 300000;               // ← ADICIONE ESTA LINHA

// ==================== FUNÇÃO PARA VERIFICAR SE É SEXTA-FEIRA ====================
function isSextaFeira(dataStr) {
    const data = new Date(dataStr + 'T12:00:00');
    const diaSemana = data.getDay(); // 0 = Dom, 1 = Seg, 2 = Ter, 3 = Qua, 4 = Qui, 5 = Sex, 6 = Sáb
    return diaSemana === 5;
}

// ==================== UTILITÁRIOS ====================
function formatarData(data) {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
}

function formatarDataBR(dataStr) {
    const [ano, mes, dia] = dataStr.split('-');
    return `${dia}/${mes}/${ano}`;
}

function isDataPassada(dataStr) {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const dataComparar = new Date(dataStr + 'T00:00:00');
    return dataComparar < hoje;
}

function isDataFutura(dataStr) {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const dataComparar = new Date(dataStr + 'T00:00:00');
    return dataComparar >= hoje;
}

function isDiaAtual(dataStr) {
    const hoje = formatarData(new Date());
    return dataStr === hoje;
}

function mostrarMensagem(texto, tipo) {
    const msgDiv = document.getElementById('message');
    if (msgDiv) {
        msgDiv.textContent = texto;
        msgDiv.className = `message ${tipo}`;
        msgDiv.style.display = 'block';
        setTimeout(() => {
            msgDiv.style.display = 'none';
        }, 3000);
    }
}

// ==================== FUNÇÕES DO FIREBASE ====================

// Carregar reservas com CACHE
async function carregarReservas() {
    // ✅ USA CACHE se tiver dados e não expirou
    if (Date.now() - ultimaAtualizacao < TEMPO_CACHE && reservas.length > 0) {
        console.log('📦 Usando cache local');
        return reservas;
    }
    
    // ✅ Busca do Firebase (cache expirou ou não tem dados)
    try {
        console.log('🔄 Buscando do Firebase...');
        const querySnapshot = await db.collection("reservas").get();
        reservas = [];
        querySnapshot.forEach((doc) => {
            reservas.push({
                id: doc.id,
                ...doc.data()
            });
        });
        ultimaAtualizacao = Date.now();  // ← ATUALIZA O TIMESTAMP
        console.log(`✅ ${reservas.length} reservas carregadas`);
    } catch (error) {
        console.error("❌ Erro ao carregar:", error);
        mostrarMensagem('Erro ao conectar com banco de dados', 'error');
    }
}

// Salvar reserva
async function salvarReserva(dados) {
    try {
        const docRef = await db.collection("reservas").add({
            ...dados,
            criadoEm: firebase.firestore.FieldValue.serverTimestamp()
        });
        return docRef.id;
    } catch (error) {
        console.error("❌ Erro ao salvar:", error);
        throw error;
    }
}

// Remover reserva
async function removerReservaFirebase(id) {
    try {
        await db.collection("reservas").doc(id).delete();
    } catch (error) {
        console.error("❌ Erro ao remover:", error);
        throw error;
    }
}

// ==================== FUNÇÕES DO PROFESSOR ====================
let professorMesAtual = new Date();
let professorDataSelecionada = null;

// FUNÇÃO PRINCIPAL DO PROFESSOR
async function inicializarProfessor() {
    console.log('🎓 Inicializando Professor...');
    await carregarReservas();
    professorMesAtual = new Date();
    professorDataSelecionada = null;
    renderizarCalendarioProfessor();
    configurarBotoesProfessor();
}

function configurarBotoesProfessor() {
    const prevBtn = document.getElementById('prevMonth');
    const nextBtn = document.getElementById('nextMonth');
    const nomeInput = document.getElementById('professorName');
    
    if (prevBtn) {
        prevBtn.onclick = () => {
            professorMesAtual.setMonth(professorMesAtual.getMonth() - 1);
            renderizarCalendarioProfessor();
        };
    }
    
    if (nextBtn) {
        nextBtn.onclick = () => {
            professorMesAtual.setMonth(professorMesAtual.getMonth() + 1);
            renderizarCalendarioProfessor();
        };
    }
    
    if (nomeInput) {
        nomeInput.oninput = () => {
            if (professorDataSelecionada) renderizarGradeProfessor();
        };
    }
}

function renderizarCalendarioProfessor() {
    const ano = professorMesAtual.getFullYear();
    const mes = professorMesAtual.getMonth();
    
    const titleEl = document.getElementById('currentMonthYear');
    if (titleEl) {
        titleEl.textContent = new Intl.DateTimeFormat('pt-BR', { 
            month: 'long', 
            year: 'numeric' 
        }).format(professorMesAtual);
    }
    
    const hoje = new Date();
    const mesAtualObj = new Date(ano, mes, 1);
    const mesHoje = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    
    const prevBtn = document.getElementById('prevMonth');
    if (prevBtn) {
        prevBtn.disabled = mesAtualObj <= mesHoje;
    }
    
    const primeiroDia = new Date(ano, mes, 1);
    const diasNoMes = new Date(ano, mes + 1, 0).getDate();
    const diaSemanaInicio = primeiroDia.getDay();
    
    let html = '';
    DIAS_SEMANA.forEach(dia => {
        html += `<div class="calendar-header">${dia}</div>`;
    });
    
    for (let i = 0; i < diaSemanaInicio; i++) {
        html += '<div class="calendar-day empty"></div>';
    }
    
    for (let dia = 1; dia <= diasNoMes; dia++) {
        const dataStr = formatarData(new Date(ano, mes, dia));
        const passada = isDataPassada(dataStr);
        const hojeFlag = isDiaAtual(dataStr);
        const selecionada = professorDataSelecionada === dataStr;
        
        let classes = 'calendar-day';
        if (passada) classes += ' past';
        if (hojeFlag) classes += ' today';
        if (selecionada) classes += ' selected';
        
        html += `<div class="${classes}" data-data="${dataStr}">${dia}</div>`;
    }
    
    const calendarEl = document.getElementById('calendar');
    if (calendarEl) {
        calendarEl.innerHTML = html;
        
        calendarEl.querySelectorAll('.calendar-day[data-data]').forEach(day => {
            day.onclick = () => {
                const data = day.dataset.data;
                if (!isDataPassada(data)) {
                    professorDataSelecionada = data;
                    renderizarCalendarioProfessor();
                    renderizarGradeProfessor();
                }
            };
        });
    }
}

async function renderizarGradeProfessor() {
    if (!professorDataSelecionada) {
        document.getElementById('scheduleContainer').style.display = 'none';
        document.getElementById('selectedDateInfo').style.display = 'block';
        return;
    }
    
    await carregarReservas();
    
    document.getElementById('selectedDateInfo').style.display = 'none';
    document.getElementById('scheduleContainer').style.display = 'block';
    document.getElementById('selectedDateTitle').textContent = 
        `Reservas para ${formatarDataBR(professorDataSelecionada)}`;
    
    const professorNome = document.getElementById('professorName')?.value || '';
    const ehSexta = isSextaFeira(professorDataSelecionada);
    
    let html = '<div class="grid-header">Horário</div>';
    PROJETORES.forEach(p => {
        html += `<div class="grid-header">Projetor ${p}</div>`;
    });
    
    HORARIOS.forEach(horario => {
        html += `<div class="time-slot">${horario.descricao}</div>`;
        
        PROJETORES.forEach(projetor => {
            const reserva = reservas.find(r => 
                r.data === professorDataSelecionada && 
                r.horario === horario.id && 
                r.projetor === projetor
            );
            
            let cellClass = 'reservation-cell';
            let content = '';
            
            if (reserva) {
                cellClass += ' occupied';
                content = `<div class="teacher-name">${reserva.professor}</div>`;
            } else {
                cellClass += ' free';
                
                // ⚠️ REGRA: Projetor 8 só disponível na SEXTA-FEIRA
                if (projetor === 8 && !ehSexta) {
                    // Projetor 8 em dia que NÃO é sexta → BLOQUEADO
                    content = `<span>🔒 Prof Ribinha </span>`;
                    cellClass += ' blocked';
                } else {
                    // Todos os outros projetores (1-7, 9, 10) → DISPONÍVEIS SEMPRE
                    // E projetor 8 também disponível na sexta
                    content = `<span>📽 Livre</span>`;
                    
                    if (professorNome.trim() && isDataFutura(professorDataSelecionada)) {
                        content += `<button onclick="reservarProfessor(${horario.id}, ${projetor})">📝 Reservar</button>`;
                    }
                }
            }
            
            html += `<div class="${cellClass}">${content}</div>`;
        });
    });
    
    document.getElementById('scheduleGrid').innerHTML = html;
}

// Função global para reservar
window.reservarProfessor = async function(horarioId, projetorNum) {
    const professorNome = document.getElementById('professorName').value;
    
    if (!professorNome.trim()) {
        mostrarMensagem('Digite seu nome para reservar', 'error');
        return;
    }
    
    if (reservas.some(r => r.data === professorDataSelecionada && r.horario === horarioId && r.projetor === projetorNum)) {
        mostrarMensagem('Horário já reservado!', 'error');
        return;
    }
    
    try {
        const id = await salvarReserva({
            data: professorDataSelecionada,
            horario: horarioId,
            projetor: projetorNum,
            professor: professorNome
        });
        
        reservas.push({ 
            id, 
            data: professorDataSelecionada, 
            horario: horarioId, 
            projetor: projetorNum, 
            professor: professorNome 
        });
        
        // ✅ ZERA O CACHE PARA FORÇAR ATUALIZAÇÃO NA PRÓXIMA BUSCA
        ultimaAtualizacao = 0;
        
        renderizarGradeProfessor();
        mostrarMensagem('Reserva realizada!', 'success');
    } catch (error) {
        mostrarMensagem('Erro ao reservar', 'error');
    }
};

// ==================== FUNÇÕES DO ADMIN ====================
let adminMesAtual = new Date();
let adminDataSelecionada = null;

// FUNÇÃO PRINCIPAL DO ADMIN
async function inicializarAdmin() {
    console.log('👑 Inicializando Admin...');
    await carregarReservas();
    adminMesAtual = new Date();
    adminDataSelecionada = null;
    renderizarCalendarioAdmin();
    atualizarEstatisticas();
    configurarBotoesAdmin();
}

function configurarBotoesAdmin() {
    const prevBtn = document.getElementById('prevMonth');
    const nextBtn = document.getElementById('nextMonth');
    
    if (prevBtn) {
        prevBtn.onclick = () => {
            adminMesAtual.setMonth(adminMesAtual.getMonth() - 1);
            renderizarCalendarioAdmin();
        };
    }
    
    if (nextBtn) {
        nextBtn.onclick = () => {
            adminMesAtual.setMonth(adminMesAtual.getMonth() + 1);
            renderizarCalendarioAdmin();
        };
    }
}

function renderizarCalendarioAdmin() {
    const ano = adminMesAtual.getFullYear();
    const mes = adminMesAtual.getMonth();
    
    const titleEl = document.getElementById('currentMonthYear');
    if (titleEl) {
        titleEl.textContent = new Intl.DateTimeFormat('pt-BR', { 
            month: 'long', 
            year: 'numeric' 
        }).format(adminMesAtual);
    }
    
    const hoje = new Date();
    const mesAtualObj = new Date(ano, mes, 1);
    const mesHoje = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    
    const prevBtn = document.getElementById('prevMonth');
    if (prevBtn) {
        prevBtn.disabled = mesAtualObj <= mesHoje;
    }
    
    const primeiroDia = new Date(ano, mes, 1);
    const diasNoMes = new Date(ano, mes + 1, 0).getDate();
    const diaSemanaInicio = primeiroDia.getDay();
    
    let html = '';
    DIAS_SEMANA.forEach(dia => {
        html += `<div class="calendar-header">${dia}</div>`;
    });
    
    for (let i = 0; i < diaSemanaInicio; i++) {
        html += '<div class="calendar-day empty"></div>';
    }
    
    for (let dia = 1; dia <= diasNoMes; dia++) {
        const dataStr = formatarData(new Date(ano, mes, dia));
        const passada = isDataPassada(dataStr);
        const hojeFlag = isDiaAtual(dataStr);
        const selecionada = adminDataSelecionada === dataStr;
        
        let classes = 'calendar-day';
        if (passada) classes += ' past';
        if (hojeFlag) classes += ' today';
        if (selecionada) classes += ' selected';
        
        html += `<div class="${classes}" data-data="${dataStr}">${dia}</div>`;
    }
    
    const calendarEl = document.getElementById('calendar');
    if (calendarEl) {
        calendarEl.innerHTML = html;
        
        calendarEl.querySelectorAll('.calendar-day[data-data]').forEach(day => {
            day.onclick = () => {
                const data = day.dataset.data;
                if (!isDataPassada(data)) {
                    adminDataSelecionada = data;
                    renderizarCalendarioAdmin();
                    renderizarGradeAdmin();
                }
            };
        });
    }
}

async function renderizarGradeAdmin() {
    if (!adminDataSelecionada) {
        document.getElementById('scheduleContainer').style.display = 'none';
        document.getElementById('selectedDateInfo').style.display = 'block';
        return;
    }
    
    await carregarReservas();
    
    document.getElementById('selectedDateInfo').style.display = 'none';
    document.getElementById('scheduleContainer').style.display = 'block';
    document.getElementById('selectedDateTitle').textContent = 
        `Gerenciar reservas para ${formatarDataBR(adminDataSelecionada)}`;
    
    const ehSexta = isSextaFeira(adminDataSelecionada);
    
    let html = '<div class="grid-header">Horário</div>';
    PROJETORES.forEach(p => {
        html += `<div class="grid-header">Projetor ${p}</div>`;
    });
    
    HORARIOS.forEach(horario => {
        html += `<div class="time-slot">${horario.descricao}</div>`;
        
        PROJETORES.forEach(projetor => {
            const reserva = reservas.find(r => 
                r.data === adminDataSelecionada && 
                r.horario === horario.id && 
                r.projetor === projetor
            );
            
            let cellClass = 'reservation-cell';
            let content = '';
            
            if (reserva) {
                cellClass += ' occupied';
                content = `<div class="teacher-name">${reserva.professor}</div>`;
                content += `<button onclick="removerReserva('${reserva.id}')" class="remove-btn">🗑 Remover</button>`;
            } else {
                cellClass += ' free';
                
                // ⚠️ REGRA: Projetor 8 só disponível na SEXTA-FEIRA (também para admin)
                if (projetor === 8 && !ehSexta) {
                    content = `<span>🔒 Só sexta</span>`;
                    cellClass += ' blocked';
                } else {
                    content = `<span>📽 Livre</span>`;
                }
            }
            
            html += `<div class="${cellClass}">${content}</div>`;
        });
    });
    
    document.getElementById('scheduleGrid').innerHTML = html;
}

// Função global para remover
window.removerReserva = async function(reservaId) {
    if (confirm('Remover reserva?')) {
        try {
            await removerReservaFirebase(reservaId);
            reservas = reservas.filter(r => r.id !== reservaId);
            
            // ✅ ZERA O CACHE PARA FORÇAR ATUALIZAÇÃO
            ultimaAtualizacao = 0;
            
            renderizarGradeAdmin();
            atualizarEstatisticas();
            mostrarMensagem('Reserva removida!', 'success');
        } catch (error) {
            mostrarMensagem('Erro ao remover', 'error');
        }
    }
};

function atualizarEstatisticas() {
    const total = reservas.length;
    const hoje = reservas.filter(r => r.data === formatarData(new Date())).length;
    const professores = [...new Set(reservas.map(r => r.professor))].length;
    
    const statsEl = document.getElementById('adminStats');
    if (statsEl) {
        statsEl.innerHTML = `
            <div class="stat-card">
                <div class="stat-number">${total}</div>
                <div class="stat-label">Total</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">${hoje}</div>
                <div class="stat-label">Hoje</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">${professores}</div>
                <div class="stat-label">Professores</div>
            </div>
        `;
    }
}

// ==================== EXPOR FUNÇÕES GLOBALMENTE ====================
window.inicializarProfessor = inicializarProfessor;
window.inicializarAdmin = inicializarAdmin;

console.log('✅ Script carregado com sucesso!');