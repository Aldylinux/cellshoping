// ==========================================
// 1. ALERTAS Y CONFIRMACIONES PERSONALIZADAS
// ==========================================
window.mostrarAlerta = function(titulo, mensaje, tipo = 'error') {
    const modal = document.getElementById('custom-alert');
    const icon = document.getElementById('alert-icon');
    
    document.getElementById('alert-title').innerText = titulo;
    document.getElementById('alert-message').innerText = mensaje;
    
    if (tipo === 'error') {
        icon.innerHTML = '<i class="fas fa-times-circle"></i>';
        icon.style.color = '#dc3545'; 
        document.getElementById('alert-title').style.color = '#dc3545';
    } else if (tipo === 'warning') {
        icon.innerHTML = '<i class="fas fa-exclamation-triangle"></i>';
        icon.style.color = 'var(--primary-orange)'; 
        document.getElementById('alert-title').style.color = 'var(--primary-orange)';
    } else if (tipo === 'success') {
        icon.innerHTML = '<i class="fas fa-check-circle"></i>';
        icon.style.color = '#28a745'; 
        document.getElementById('alert-title').style.color = '#28a745';
    }
    
    modal.style.display = 'block';
};

window.cerrarAlerta = function() {
    document.getElementById('custom-alert').style.display = 'none';
};

// NUEVO: Cuadro de diálogo bonito para reemplazar window.confirm
window.mostrarConfirmacion = function(titulo, mensaje, callbackAccept) {
    const modal = document.getElementById('custom-confirm');
    document.getElementById('confirm-title').innerText = titulo;
    document.getElementById('confirm-message').innerText = mensaje;
    
    const btnAccept = document.getElementById('btn-confirm-accept');
    const btnCancel = document.getElementById('btn-confirm-cancel');
    
    btnAccept.onclick = function() {
        modal.style.display = 'none';
        callbackAccept(); // Ejecuta la orden de borrar si da Aceptar
    };
    
    btnCancel.onclick = function() {
        modal.style.display = 'none'; // Solo cierra si da Cancelar
    };
    
    modal.style.display = 'block';
};

window.formatearMoneda = function(input) {
    let valor = input.value.replace(/\D/g, ''); 
    if (valor === '') { input.value = ''; return; }
    input.value = new Intl.NumberFormat('es-CO').format(valor); 
};
const limpiarNumero = (texto) => parseInt(texto.replace(/\./g, '')) || 0;
const limpiarFecha = (fecha) => fecha ? fecha.split('T')[0] : '';


// ==========================================
// 2. REGISTRO PWA Y MENÚS
// ==========================================
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(err => console.log(err)));
}

let eventoInstalacion = null;
const installBanner = document.getElementById('install-banner');
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    eventoInstalacion = e;
    if(installBanner) installBanner.style.display = 'flex'; 
});

const btnInstalar = document.getElementById('btn-instalar');
if(btnInstalar) {
    btnInstalar.addEventListener('click', async () => {
        installBanner.style.display = 'none';
        if (eventoInstalacion) {
            eventoInstalacion.prompt();
            await eventoInstalacion.userChoice;
            eventoInstalacion = null;
        }
    });
}
const btnCerrarBanner = document.getElementById('btn-cerrar-banner');
if(btnCerrarBanner) btnCerrarBanner.addEventListener('click', () => installBanner.style.display = 'none');

const menuToggle = document.getElementById('menu-toggle');
const sidebar = document.querySelector('.sidebar');
const overlay = document.getElementById('mobile-overlay');

function toggleMenu() {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('active');
}
if(menuToggle) menuToggle.addEventListener('click', toggleMenu);
if(overlay) overlay.addEventListener('click', toggleMenu);

function showTab(tabId, boton) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(tabId).classList.add('active');
    
    if (boton) {
        boton.classList.add('active');
    } else {
        const btnActivo = document.querySelector(`.nav-btn[onclick*="${tabId}"]`);
        if(btnActivo) btnActivo.classList.add('active');
    }
    if (sidebar && sidebar.classList.contains('open')) toggleMenu();
}

const formatCOP = (num) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(num);

// ==========================================
// 3. BASES DE DATOS LOCALES Y GOOGLE SHEETS
// ==========================================
let inventario = [];
let ventas = [];
let registroHistorico = [];
let facturas = []; 
let equipoEncontrado = null; 

try {
    inventario = JSON.parse(localStorage.getItem('cellshopping_inventario')) || [];
    ventas = JSON.parse(localStorage.getItem('cellshopping_ventas')) || [];
    registroHistorico = JSON.parse(localStorage.getItem('cellshopping_registro')) || inventario.slice(); 
    facturas = JSON.parse(localStorage.getItem('cellshopping_facturas')) || [];
} catch(e) {
    console.warn("Memoria local reiniciada");
}

inventario = inventario.filter(eq => eq && eq.imei);
ventas = ventas.filter(eq => eq && eq.imei);

// 🚨 AQUÍ PEGAS LA URL DE TU APPS SCRIPT 🚨
const API_URL = "https://script.google.com/macros/s/AKfycbwjupLsZimvhXMq-gipQve7R57lSFR6eHkP8OhTM2pgYZTjLJKzrl8v_OKSVBCm-JgSjQ/exec"; 

async function sincronizarDesdeNube() {
    if (!API_URL || API_URL.includes("AQUI_PEGA")) return;
    try {
        const respuesta = await fetch(API_URL);
        const datos = await respuesta.json();
        inventario = datos.inventario || [];
        ventas = datos.ventas || [];
        registroHistorico = datos.registro || [];
        facturas = datos.facturas || []; 
        guardarDatosLocales();
        renderizarVistas();
    } catch (error) {
        console.log("Error al sincronizar con la nube, usando datos locales:", error);
    }
}
sincronizarDesdeNube();

function guardarDatosLocales() {
    localStorage.setItem('cellshopping_inventario', JSON.stringify(inventario));
    localStorage.setItem('cellshopping_ventas', JSON.stringify(ventas));
    localStorage.setItem('cellshopping_registro', JSON.stringify(registroHistorico));
    localStorage.setItem('cellshopping_facturas', JSON.stringify(facturas));
}

function renderizarVistas() {
    const tbodyInventario = document.querySelector('#tabla-inventario tbody');
    const tbodyVentas = document.querySelector('#tabla-ventas tbody');
    const tbodyRegistro = document.querySelector('#tabla-registro tbody');
    const tbodyFacturas = document.querySelector('#tabla-facturas tbody');
    const listaImeis = document.getElementById('lista-imeis');
    const listaImeisVentas = document.getElementById('lista-imeis-ventas');
    
    if(tbodyInventario) tbodyInventario.innerHTML = '';
    if(listaImeis) listaImeis.innerHTML = ''; 
    
    inventario.forEach((equipo, index) => {
        if(!equipo || !equipo.imei) return;
        if(tbodyInventario) tbodyInventario.innerHTML += `
            <tr>
                <td style="color: var(--primary-orange); font-weight: bold;">${index + 1}</td>
                <td>${limpiarFecha(equipo.fecha)}</td><td>${equipo.imei}</td>
                <td><strong>${equipo.modelo}</strong></td><td>${equipo.ram}/${equipo.rom}</td>
                <td>${formatCOP(equipo.precio_entrada)}</td>
            </tr>`;
        if(listaImeis) listaImeis.innerHTML += `<option value="${equipo.imei}">${equipo.modelo}</option>`;
    });

    if(tbodyVentas) tbodyVentas.innerHTML = '';
    if(listaImeisVentas) listaImeisVentas.innerHTML = '';
    
    const selectMes = document.getElementById('filtro-mes-ventas');
    const mesActualFiltro = selectMes ? selectMes.value : 'todos';
    
    let mesesDisponibles = new Set();
    ventas.forEach(v => {
        const match = String(v.fecha_hora_venta).match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
        if (match) mesesDisponibles.add(`${match[2].padStart(2, '0')}/${match[3]}`); 
    });

    if (selectMes) {
        selectMes.innerHTML = '<option value="todos">Mes: Todos</option>';
        const nombresMeses = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
        Array.from(mesesDisponibles).sort().reverse().forEach(mes => {
            const [m, a] = mes.split('/');
            const opt = document.createElement('option');
            opt.value = mes;
            opt.textContent = `${nombresMeses[parseInt(m)-1]} ${a}`;
            if(mes === mesActualFiltro) opt.selected = true;
            selectMes.appendChild(opt);
        });
    }

    const ventasFiltradas = ventas.filter(v => {
        if(!v || !v.imei) return false;
        if (mesActualFiltro === 'todos') return true;
        const match = String(v.fecha_hora_venta).match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
        if(match) {
            return `${match[2].padStart(2, '0')}/${match[3]}` === mesActualFiltro;
        }
        return true;
    });

    let totalVentaCalculado = 0;
    let totalGananciaCalculado = 0;
    
    ventasFiltradas.forEach(venta => {
        let valorNetoVenta = venta.venta_neta !== undefined ? venta.venta_neta : (venta.precio_venta - (venta.cuota_fantasma || 0));
        
        totalVentaCalculado += valorNetoVenta;
        totalGananciaCalculado += venta.ganancia;
        
        let textoAbono = `<br><small style="color: #666;">Precio: ${formatCOP(venta.precio_venta)}`;
        if (venta.cuota_inicial > 0) textoAbono += `<br>Abono Real: ${formatCOP(venta.cuota_inicial)}`;
        if (venta.cuota_fantasma > 0) textoAbono += `<br>Fantasma: ${formatCOP(venta.cuota_fantasma)}`;
        textoAbono += `</small>`;
        
        if(tbodyVentas) tbodyVentas.innerHTML += `
            <tr>
                <td style="font-size: 13px;">${limpiarFecha(venta.fecha_hora_venta)}</td>
                <td>${venta.imei}</td><td><strong>${venta.modelo}</strong></td>
                <td>${formatCOP(venta.precio_entrada)}</td>
                <td><span style="color: #dc3545; font-weight: bold;">${formatCOP(valorNetoVenta)}</span> ${textoAbono}</td>
                <td style="color: var(--primary-orange); font-size: 13px;">${venta.plataforma || 'N/A'}</td>
                <td style="color: #28a745; font-weight: bold;">+ ${formatCOP(venta.ganancia)}</td>
            </tr>`;
            
        if(listaImeisVentas) listaImeisVentas.innerHTML += `<option value="${venta.imei}">${venta.modelo}</option>`;
    });

    if (ventasFiltradas.length > 0 && tbodyVentas) {
        tbodyVentas.innerHTML += `
            <tr style="background-color: rgba(255, 102, 0, 0.1);">
                <td colspan="4" style="text-align: right; font-weight: bold; color: var(--primary-orange); font-size: 15px;">TOTALES ${mesActualFiltro === 'todos' ? 'GENERALES' : 'DEL MES'}:</td>
                <td style="font-weight: bold; color: #dc3545; font-size: 15px;">${formatCOP(totalVentaCalculado)}</td>
                <td></td>
                <td style="font-weight: bold; color: #28a745; font-size: 15px;">+ ${formatCOP(totalGananciaCalculado)}</td>
            </tr>`;
    }

    if(tbodyRegistro) {
        tbodyRegistro.innerHTML = '';
        registroHistorico.forEach(equipo => {
            if(!equipo || !equipo.imei) return;
            tbodyRegistro.innerHTML += `
                <tr>
                    <td>${limpiarFecha(equipo.fecha)}</td><td>${equipo.imei}</td>
                    <td><strong>${equipo.modelo}</strong></td><td>${equipo.ram}/${equipo.rom}</td>
                    <td>${formatCOP(equipo.precio_entrada)}</td>
                </tr>`;
        });
    }

    if(tbodyFacturas) tbodyFacturas.innerHTML = '';
    
    const selectMesFacturas = document.getElementById('filtro-mes-facturas');
    let mesFiltroFacturas = selectMesFacturas ? selectMesFacturas.value : 'todos';

    if (selectMesFacturas && !selectMesFacturas.dataset.init) {
        const hoy = new Date();
        mesFiltroFacturas = `${String(hoy.getMonth() + 1).padStart(2, '0')}/${hoy.getFullYear()}`;
        selectMesFacturas.dataset.init = "true";
    }

    let mesesFacturasDisp = new Set();
    facturas.forEach(f => {
        const match = String(f.fecha_factura).match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
        if (match) mesesFacturasDisp.add(`${match[2].padStart(2, '0')}/${match[3]}`); 
    });

    if (selectMesFacturas) {
        selectMesFacturas.innerHTML = '<option value="todos">Mes: Todos</option>';
        const nombresMeses = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
        Array.from(mesesFacturasDisp).sort().reverse().forEach(mes => {
            const [m, a] = mes.split('/');
            const opt = document.createElement('option');
            opt.value = mes;
            opt.textContent = `${nombresMeses[parseInt(m)-1]} ${a}`;
            if (mes === mesFiltroFacturas) opt.selected = true;
            selectMesFacturas.appendChild(opt);
        });
        
        if(selectMesFacturas.selectedIndex === -1) {
            selectMesFacturas.value = 'todos';
            mesFiltroFacturas = 'todos';
        }
    }

    const facturasFiltradas = facturas.filter(f => {
        if(!f || !f.cliente_nombre) return false;
        if (mesFiltroFacturas === 'todos') return true;
        const match = String(f.fecha_factura).match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
        if(match) return `${match[2].padStart(2, '0')}/${match[3]}` === mesFiltroFacturas;
        return true;
    });

    facturasFiltradas.forEach(f => {
        const indexOriginal = facturas.indexOf(f);
        if (tbodyFacturas) tbodyFacturas.innerHTML += `
            <tr>
                <td style="font-size: 13px;">${limpiarFecha(f.fecha_factura)}</td>
                <td><strong>${f.cliente_nombre}</strong></td>
                <td>${f.cliente_cedula}</td>
                <td>${f.cliente_telefono}</td>
                <td>${f.modelo}<br><small style="color:var(--text-muted)">IMEI: ${f.imei}</small></td>
                <td style="color: var(--primary-orange);">${f.vendedor}</td>
                <td>
                    <div style="display:flex; gap:5px;">
                        <button class="btn-pdf" style="padding: 8px; background-color: #28a745;" onclick="descargarFacturaHistorica(${indexOriginal})" title="Descargar PDF WhatsApp"><i class="fas fa-download"></i></button>
                        <button class="btn-pdf" style="padding: 8px;" onclick="eliminarFactura(${indexOriginal})" title="Eliminar Factura"><i class="fas fa-trash"></i></button>
                    </div>
                </td>
            </tr>`;
    });
}

// ==========================================
// NUEVO: ELIMINAR FACTURA DEL HISTORIAL CON CUADRO BONITO
// ==========================================
window.eliminarFactura = function(index) {
    mostrarConfirmacion(
        "Eliminar Factura", 
        "¿Estás seguro de que deseas eliminar esta factura de forma permanente? Esta acción no se puede deshacer.", 
        function() {
            const facturaAEliminar = facturas[index];
            facturas.splice(index, 1);
            guardarDatosLocales();
            renderizarVistas();
            
            if(API_URL && !API_URL.includes("AQUI_PEGA")) {
                fetch(API_URL, {
                    method: 'POST',
                    body: JSON.stringify({ accion: 'eliminar_factura', id_factura: facturaAEliminar.id_factura, imei: facturaAEliminar.imei }),
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' }
                }).catch(err => console.log("Error borrando en nube: ", err));
            }
        }
    );
};

// ==========================================
// 4. AUTOCOMPLETADO IMEI Y PREVENCIÓN DE DUPLICADOS
// ==========================================
const tacDB = { "35912345": { modelo: "Samsung Galaxy A54", ram: 8, rom: 256 } };

async function autocompletarDatosIMEI(imei) {
    const equipoExistente = inventario.find(eq => eq && eq.imei && String(eq.imei) === String(imei));
    
    if (equipoExistente) {
        document.getElementById('modelo').value = "";
        document.getElementById('ram').value = "";
        document.getElementById('rom').value = "";
        
        document.getElementById('modelo').placeholder = "❌ IMEI YA REGISTRADO";
        document.getElementById('modelo').style.borderColor = "#dc3545"; 
        document.getElementById('imei').style.borderColor = "#dc3545"; 
        
        mostrarAlerta('IMEI Duplicado', `Este equipo (IMEI: ${equipoExistente.imei}) ya está en el inventario actual.\n\nModelo: ${equipoExistente.modelo}\nIngresado el: ${limpiarFecha(equipoExistente.fecha)}`, 'error');
        
        setTimeout(() => { 
            document.getElementById('modelo').style.borderColor = "var(--border-color)"; 
            document.getElementById('imei').style.borderColor = "var(--border-color)"; 
            document.getElementById('imei').value = ""; 
            document.getElementById('modelo').placeholder = "Ej: Samsung Galaxy A54";
        }, 3500);
        
        return; 
    }

    const tac = String(imei).substring(0, 8);
    const spinner = document.getElementById('loading-imei');
    const btnScan = document.getElementById('btn-scan-imei');
    
    if(spinner) spinner.style.display = 'block';
    if(btnScan) btnScan.style.display = 'none';

    await new Promise(resolve => setTimeout(resolve, 1000));

    if (tacDB[tac]) {
        document.getElementById('modelo').value = tacDB[tac].modelo;
        document.getElementById('ram').value = tacDB[tac].ram;
        document.getElementById('rom').value = tacDB[tac].rom;
        document.getElementById('modelo').style.borderColor = "#28a745";
        setTimeout(() => { document.getElementById('modelo').style.borderColor = "var(--border-color)"; }, 1500);
        if(spinner) spinner.style.display = 'none';
        if(btnScan) btnScan.style.display = 'flex';
        return;
    }

    try {
        const respuesta = await fetch(`https://api.imeidb.org/v1/tac/${tac}`);
        if (!respuesta.ok) throw new Error("API denegada");
        const datos = await respuesta.json();
        
        document.getElementById('modelo').value = datos.model || "";
        document.getElementById('ram').value = datos.ram || "";
        document.getElementById('rom').value = datos.rom || "";
        document.getElementById('modelo').style.borderColor = "#28a745";
        setTimeout(() => { document.getElementById('modelo').style.borderColor = "var(--border-color)"; }, 1500);
    } catch (error) {
        document.getElementById('modelo').value = "";
        document.getElementById('ram').value = "";
        document.getElementById('rom').value = "";
        document.getElementById('modelo').placeholder = `TAC (${tac}) no hallado en red...`;
        document.getElementById('modelo').style.borderColor = "#ffcc00";
        setTimeout(() => { document.getElementById('modelo').style.borderColor = "var(--border-color)"; }, 2500);
    } finally {
        if(spinner) spinner.style.display = 'none';
        if(btnScan) btnScan.style.display = 'flex';
    }
}

document.getElementById('imei').addEventListener('input', function(e) {
    const val = e.target.value;
    if(val.length === 15) {
        if(document.getElementById('loading-imei').style.display === 'block') return;
        autocompletarDatosIMEI(val);
    }
});

// ==========================================
// 5. INGRESOS Y VENTAS
// ==========================================
document.getElementById('form-ingreso').addEventListener('submit', function(e) {
    e.preventDefault();
    const imeiIngresado = document.getElementById('imei').value;
    
    if (inventario.find(eq => eq && eq.imei && String(eq.imei) === String(imeiIngresado))) {
        mostrarAlerta('Atención', 'Este IMEI ya se encuentra registrado en el inventario actual.', 'warning');
        return;
    }

    const nuevoEquipo = {
        imei: imeiIngresado,
        fecha: document.getElementById('fecha').value,
        modelo: document.getElementById('modelo').value,
        ram: document.getElementById('ram').value,
        rom: document.getElementById('rom').value,
        precio_entrada: limpiarNumero(document.getElementById('precio_entrada').value)
    };

    inventario.push(nuevoEquipo);
    registroHistorico.push(nuevoEquipo);
    
    guardarDatosLocales();
    renderizarVistas();
    
    this.reset();
    document.getElementById('fecha').value = new Date().toISOString().split('T')[0];
    
    const btnGuardar = this.querySelector('button[type="submit"]');
    const textoOriginal = btnGuardar.innerHTML;
    const fondoOriginal = btnGuardar.style.backgroundColor;
    
    btnGuardar.innerHTML = '<i class="fas fa-check-circle"></i> ¡Equipo Agregado!';
    btnGuardar.style.backgroundColor = '#28a745'; 
    
    setTimeout(() => {
        btnGuardar.innerHTML = textoOriginal;
        btnGuardar.style.backgroundColor = fondoOriginal;
    }, 2000); 

    if(API_URL && !API_URL.includes("AQUI_PEGA")) {
        fetch(API_URL, {
            method: 'POST',
            body: JSON.stringify({ accion: 'agregar', equipo: nuevoEquipo }),
            headers: { 'Content-Type': 'text/plain;charset=utf-8' }
        }).catch(err => console.log(err));
    }
});

document.getElementById('buscar_imei').addEventListener('input', function(e) {
    const valorInput = e.target.value;
    equipoEncontrado = inventario.find(eq => eq && eq.imei && String(eq.imei) === String(valorInput));
    
    const infoBox = document.getElementById('info-equipo-venta');
    const btnConfirmar = document.getElementById('btn-confirmar-venta');

    if (equipoEncontrado) {
        document.getElementById('detalle-modelo').innerText = `${equipoEncontrado.modelo} (${equipoEncontrado.ram}GB / ${equipoEncontrado.rom}GB)`;
        document.getElementById('detalle-costo').innerText = `Costo: ${formatCOP(equipoEncontrado.precio_entrada)}`;
        infoBox.style.display = 'block';
        btnConfirmar.disabled = false;
    } else {
        infoBox.style.display = 'none';
        btnConfirmar.disabled = true;
    }
});

document.getElementById('form-venta').addEventListener('submit', function(e) {
    e.preventDefault();
    if (!equipoEncontrado) return;

    const precioVenta = limpiarNumero(document.getElementById('precio_venta').value);
    const plataformaSeleccionada = document.getElementById('plataforma_venta').value;
    
    const cuotaInput = document.getElementById('cuota_inicial');
    const cuotaInicialReal = cuotaInput && cuotaInput.value ? limpiarNumero(cuotaInput.value) : 0;
    
    const fantasmaInput = document.getElementById('cuota_fantasma');
    const cuotaFantasma = fantasmaInput && fantasmaInput.value ? limpiarNumero(fantasmaInput.value) : 0;

    const ventaNeta = precioVenta - cuotaFantasma;
    const saldoPendiente = precioVenta - cuotaInicialReal - cuotaFantasma;
    const ganancia = ventaNeta - equipoEncontrado.precio_entrada;
    
    const ahora = new Date();
    const nuevaVenta = {
        ...equipoEncontrado,
        fecha_hora_venta: `${ahora.toLocaleDateString('es-CO')} - ${ahora.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}`,
        precio_venta: precioVenta,
        cuota_inicial: cuotaInicialReal,
        cuota_fantasma: cuotaFantasma,
        venta_neta: ventaNeta,
        saldo_pendiente: saldoPendiente,
        plataforma: plataformaSeleccionada,
        ganancia: ganancia
    };

    inventario = inventario.filter(item => item && String(item.imei) !== String(equipoEncontrado.imei));
    ventas.push(nuevaVenta);
    
    guardarDatosLocales();
    renderizarVistas();
    this.reset();
    document.getElementById('info-equipo-venta').style.display = 'none';
    document.getElementById('btn-confirmar-venta').disabled = true;
    equipoEncontrado = null;
    showTab('ventas');

    if(API_URL && !API_URL.includes("AQUI_PEGA")) {
        fetch(API_URL, {
            method: 'POST',
            body: JSON.stringify({ accion: 'vender', venta: nuevaVenta }),
            headers: { 'Content-Type': 'text/plain;charset=utf-8' }
        }).catch(err => console.log(err));
    }
});

// ==========================================
// 6. ESCÁNER
// ==========================================
let escannerActivo = null;
let inputDestino = '';

function abrirScanner(inputId) {
    inputDestino = inputId;
    document.getElementById('scanner-modal').style.display = 'block';
    
    escannerActivo = new Html5Qrcode("reader");
    escannerActivo.start(
        { facingMode: "environment" }, 
        { fps: 10, qrbox: { width: 280, height: 100 } }, 
        onScanSuccess, 
        () => {}
    ).catch(err => {
        mostrarAlerta('Permisos Denegados', 'Otorga permisos de cámara a tu navegador para poder escanear el código.', 'warning');
        cerrarScanner();
    });
}

function cerrarScanner() {
    document.getElementById('scanner-modal').style.display = 'none';
    if(escannerActivo) {
        escannerActivo.stop().then(() => {
            escannerActivo.clear();
            escannerActivo = null;
        }).catch(err => console.log(err));
    }
}

function onScanSuccess(textoDecodificado) {
    const inputElement = document.getElementById(inputDestino);
    inputElement.value = textoDecodificado;
    inputElement.dispatchEvent(new Event('input', { bubbles: true })); 
    cerrarScanner();
}

document.getElementById('fecha').value = new Date().toISOString().split('T')[0];

// ==========================================
// 8. GENERADOR DE REPORTES PDF (TABLAS)
// ==========================================
window.descargarPDF = function(tipo) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('l', 'mm', 'a4'); 

    let titulo = "";
    let columnas = [];
    let filas = [];

    if (tipo === 'inventario') {
        titulo = "Inventario Actual - Cellshoping";
        columnas = ["N°", "Fecha", "IMEI", "Modelo", "RAM/ROM", "Precio Costo"];
        filas = inventario.map((eq, index) => [
            index + 1, limpiarFecha(eq.fecha), eq.imei, eq.modelo, `${eq.ram} / ${eq.rom}`, formatCOP(eq.precio_entrada)
        ]);
    } else if (tipo === 'ventas') {
        titulo = "Historial de Ventas - Cellshoping";
        columnas = ["Fecha Venta", "IMEI", "Modelo", "Plataforma", "Costo", "Venta Neta", "Ganancia"];
        
        const selectMes = document.getElementById('filtro-mes-ventas');
        const mesActualFiltro = selectMes ? selectMes.value : 'todos';
        
        const ventasFiltradasPDF = ventas.filter(v => {
            if(!v || !v.imei) return false;
            if (mesActualFiltro === 'todos') return true;
            const match = String(v.fecha_hora_venta).match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
            if(match) return `${match[2].padStart(2, '0')}/${match[3]}` === mesActualFiltro;
            return true;
        });

        let tVenta = 0;
        let tGanancia = 0;

        filas = ventasFiltradasPDF.map(v => {
            let valorNeto = v.venta_neta !== undefined ? v.venta_neta : (v.precio_venta - (v.cuota_fantasma || 0));
            tVenta += valorNeto;
            tGanancia += v.ganancia;
            
            return [
                limpiarFecha(v.fecha_hora_venta), v.imei, v.modelo, v.plataforma || 'Contado', 
                formatCOP(v.precio_entrada), formatCOP(valorNeto), formatCOP(v.ganancia)
            ];
        });

        if (ventasFiltradasPDF.length > 0) {
            filas.push(["", "", "", "TOTALES:", "", formatCOP(tVenta), formatCOP(tGanancia)]);
        }

    } else if (tipo === 'registro') {
        titulo = "Registro Histórico Master - Cellshoping";
        columnas = ["Fecha Ingreso", "IMEI", "Modelo", "RAM/ROM", "Precio Costo"];
        filas = registroHistorico.map(eq => [
            limpiarFecha(eq.fecha), eq.imei, eq.modelo, `${eq.ram} / ${eq.rom}`, formatCOP(eq.precio_entrada)
        ]);
    } else if (tipo === 'facturas') {
        titulo = "Historial de Facturas - Cellshoping";
        columnas = ["Fecha", "Cliente", "Cédula", "Teléfono", "Equipo / IMEI", "Vendedor"];
        
        const selectMes = document.getElementById('filtro-mes-facturas');
        const mesFiltro = selectMes ? selectMes.value : 'todos';
        
        const filtradasPDF = facturas.filter(f => {
            if(!f || !f.cliente_nombre) return false;
            if (mesFiltro === 'todos') return true;
            const match = String(f.fecha_factura).match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
            if(match) return `${match[2].padStart(2, '0')}/${match[3]}` === mesFiltro;
            return true;
        });

        filas = filtradasPDF.map(f => [
            limpiarFecha(f.fecha_factura), f.cliente_nombre, f.cliente_cedula, f.cliente_telefono, 
            `${f.modelo}\n(${f.imei})`, f.vendedor
        ]);
    }

    doc.setFontSize(18);
    doc.setTextColor(255, 102, 0); 
    doc.text(titulo, 14, 20);
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100); 
    doc.text(`Reporte generado el: ${new Date().toLocaleString('es-CO')}`, 14, 28);

    doc.autoTable({
        startY: 35,
        head: [columnas],
        body: filas,
        theme: 'grid',
        headStyles: { fillColor: [255, 102, 0], textColor: [255, 255, 255], fontStyle: 'bold' },
        styles: { fontSize: 10, textColor: [0, 0, 0], cellPadding: 4 },
        didParseCell: function (data) {
            if (data.section === 'body') {
                const nombreColumna = columnas[data.column.index];
                if (nombreColumna === "Precio Costo" || nombreColumna === "Costo") { data.cell.styles.textColor = [40, 167, 69]; data.cell.styles.fontStyle = 'bold'; }
                if (nombreColumna === "Venta" || nombreColumna === "Venta Neta") { data.cell.styles.textColor = [220, 53, 69]; data.cell.styles.fontStyle = 'bold'; }
                if (nombreColumna === "Plataforma") { data.cell.styles.textColor = [0, 123, 255]; data.cell.styles.fontStyle = 'bold'; }
                
                if (data.row.raw && data.row.raw[3] === "TOTALES:") {
                    data.cell.styles.fontStyle = 'bold';
                    data.cell.styles.fillColor = [255, 240, 230]; 
                }
            }
        }
    });

    const nombreArchivo = titulo.replace(/ /g, "_").toLowerCase();
    doc.save(`${nombreArchivo}.pdf`);
};

// ==========================================
// 9. MÓDULO DE FACTURACIÓN Y COMPARTIR
// ==========================================
let equipoVendidoEncontrado = null;
let firmaRealizada = false; 

const canvasFirma = document.getElementById('firma_cliente');
let ctxFirma = canvasFirma ? canvasFirma.getContext('2d') : null;
let dibujando = false;

if (canvasFirma) {
    const obtenerPos = (e) => {
        const rect = canvasFirma.getBoundingClientRect();
        const clienteX = e.touches ? e.touches[0].clientX : e.clientX;
        const clienteY = e.touches ? e.touches[0].clientY : e.clientY;
        return { x: (clienteX - rect.left) * (canvasFirma.width / rect.width), y: (clienteY - rect.top) * (canvasFirma.height / rect.height) };
    };

    const iniciar = (e) => { e.preventDefault(); dibujando = true; const pos = obtenerPos(e); ctxFirma.beginPath(); ctxFirma.moveTo(pos.x, pos.y); };
    const dibujar = (e) => { 
        if (!dibujando) return; 
        e.preventDefault(); const pos = obtenerPos(e); 
        ctxFirma.lineTo(pos.x, pos.y); ctxFirma.strokeStyle = '#000000'; ctxFirma.lineWidth = 2; ctxFirma.stroke(); 
        firmaRealizada = true; 
    };
    const detener = () => { dibujando = false; ctxFirma.closePath(); };

    canvasFirma.addEventListener('mousedown', iniciar);
    canvasFirma.addEventListener('mousemove', dibujar);
    canvasFirma.addEventListener('mouseup', detener);
    canvasFirma.addEventListener('mouseleave', detener);
    canvasFirma.addEventListener('touchstart', iniciar, { passive: false }); 
    canvasFirma.addEventListener('touchmove', dibujar, { passive: false });
    canvasFirma.addEventListener('touchend', detener);
    
    window.limpiarFirma = () => { 
        if(ctxFirma) {
            ctxFirma.fillStyle = "#ffffff"; 
            ctxFirma.fillRect(0, 0, canvasFirma.width, canvasFirma.height);
            firmaRealizada = false; 
        }
    };
    limpiarFirma(); 
}

const inputBuscarFactura = document.getElementById('buscar_imei_factura');
if (inputBuscarFactura) {
    inputBuscarFactura.addEventListener('input', function(e) {
        const valorInput = e.target.value;
        equipoVendidoEncontrado = ventas.find(eq => eq && eq.imei && String(eq.imei) === String(valorInput));
        
        const infoBox = document.getElementById('info-equipo-factura');
        const btnGenerar = document.getElementById('btn-generar-factura');

        if (equipoVendidoEncontrado) {
            document.getElementById('detalle-modelo-factura').innerText = `${equipoVendidoEncontrado.modelo}`;
            document.getElementById('detalle-venta-factura').innerText = `Vendido por: ${formatCOP(equipoVendidoEncontrado.precio_venta)} (${equipoVendidoEncontrado.plataforma || 'Contado'})`;
            infoBox.style.display = 'block';
            btnGenerar.disabled = false;
        } else {
            infoBox.style.display = 'none';
            btnGenerar.disabled = true;
        }
    });
}

// ==========================================
// SOLUCIÓN PC: IMPRESIÓN CON VENTANA POPUP
// ==========================================
const formFactura = document.getElementById('form-factura');
if (formFactura) {
    formFactura.addEventListener('submit', function(e) {
        e.preventDefault();
        if (!equipoVendidoEncontrado) return;

        const nombre = document.getElementById('cliente_nombre').value.toUpperCase();
        const cedula = document.getElementById('cliente_cedula').value;
        const telefono = document.getElementById('cliente_telefono').value;
        const vendedor = document.getElementById('vendedor_nombre').value;
        
        const cuotas = document.getElementById('factura_cuotas') ? document.getElementById('factura_cuotas').value : '';
        const valorCuota = document.getElementById('factura_valor_cuota') ? document.getElementById('factura_valor_cuota').value : '';
        const frecuencia = document.getElementById('factura_frecuencia') ? document.getElementById('factura_frecuencia').value : '';
        const firmaDatos = (canvasFirma && firmaRealizada) ? canvasFirma.toDataURL('image/jpeg', 0.6) : null; 
        
        const numeroFactura = "FAC-" + Math.floor(Date.now() / 1000).toString();

        imprimirTicketPOS(equipoVendidoEncontrado, nombre, cedula, telefono, vendedor, firmaDatos, cuotas, valorCuota, frecuencia, numeroFactura);
        
        const nuevaFactura = {
            id_factura: numeroFactura,
            fecha_factura: new Date().toLocaleDateString('es-CO'),
            cliente_nombre: nombre,
            cliente_cedula: cedula,
            cliente_telefono: telefono,
            vendedor: vendedor,
            imei: equipoVendidoEncontrado.imei,
            modelo: equipoVendidoEncontrado.modelo,
            plataforma: equipoVendidoEncontrado.plataforma || 'Contado',
            precio_total: equipoVendidoEncontrado.precio_venta,
            cuota_inicial: equipoVendidoEncontrado.cuota_inicial || 0,
            cuota_fantasma: equipoVendidoEncontrado.cuota_fantasma || 0,
            venta_neta: equipoVendidoEncontrado.venta_neta !== undefined ? equipoVendidoEncontrado.venta_neta : (equipoVendidoEncontrado.precio_venta - (equipoVendidoEncontrado.cuota_fantasma || 0)),
            saldo_pendiente: equipoVendidoEncontrado.saldo_pendiente !== undefined ? equipoVendidoEncontrado.saldo_pendiente : equipoVendidoEncontrado.precio_venta,
            cuotas: cuotas || 0,
            valor_cuota: valorCuota || 0,
            frecuencia_dias: frecuencia || 'N/A'
        };

        facturas.push(nuevaFactura);
        guardarDatosLocales();
        renderizarVistas();

        if(API_URL && !API_URL.includes("AQUI_PEGA")) {
            fetch(API_URL, {
                method: 'POST',
                body: JSON.stringify({ accion: 'guardar_factura', factura: nuevaFactura }),
                headers: { 'Content-Type': 'text/plain;charset=utf-8' }
            })
            .then(() => {
                mostrarAlerta('Operación Exitosa', 'La factura fue enviada a imprimir y guardada en el historial.', 'success');
            })
            .catch(err => console.log("Error guardando factura: ", err));
        }

        this.reset();
        limpiarFirma();
        document.getElementById('info-equipo-factura').style.display = 'none';
        document.getElementById('btn-generar-factura').disabled = true;
        equipoVendidoEncontrado = null;
    });
}

function imprimirTicketPOS(equipo, cliente, cedula, telefono, vendedor, firmaClienteBase64, cuotas, valorCuota, frecuencia, numeroFactura) {
    const fechaActual = new Date().toLocaleString('es-CO');
    
    let cuotaR = equipo.cuota_inicial || 0;
    let cuotaF = equipo.cuota_fantasma || 0;
    let abonoMostrar = cuotaR + cuotaF;
    let saldoMostrar = equipo.precio_venta - abonoMostrar;

    let firmaHTML = firmaClienteBase64 
        ? `<img src="${firmaClienteBase64}" style="max-width: 150px; max-height: 60px; display: block; margin: 0 auto; filter: grayscale(100%);">` 
        : `<div style="font-family: 'Brush Script MT', cursive; font-size: 20px; text-align: center; padding: 5px 0;">${cliente}</div>`;

    let logoRuta = window.location.origin + window.location.pathname.replace('index.html', '') + 'logo.png';

    let ticketHTML = `
    <html>
    <head>
        <title>Ticket POS</title>
        <style>
            @page { margin: 0; size: 80mm 210mm; }
            body { 
                font-family: 'Courier New', Courier, monospace; 
                font-size: 11px; color: #000; 
                width: 72mm; margin: 0; padding: 2mm 0; 
                background: white; 
            }
            .t-center { text-align: center; }
            .t-left { text-align: left; }
            .t-bold { font-weight: bold; }
            .t-divider { border-top: 1px dashed #000; margin: 6px 0; }
            table { width: 100%; font-size: 11px; border-collapse: collapse; }
            td { padding: 2px 2px 2px 0; }
            .td-value { text-align: right; white-space: nowrap; }
        </style>
    </head>
    <body onload="window.print(); window.onafterprint = function(){ window.close(); }">
        <div class="t-center">
            <img src="${logoRuta}" style="max-width: 120px; filter: grayscale(100%);">
            <div class="t-bold" style="font-size: 16px; margin-top: 5px;">CELLSHOPING</div>
            <div>NIT: 16075376</div>
            <div>Cra 8 # 5-33 Centro</div>
            <div>Fresno - Tolima</div>
            <div>Tel: 320 640 00 84</div>
        </div>
        <div class="t-divider"></div>
        <div><strong>FACTURA:</strong> ${numeroFactura}</div>
        <div><strong>FECHA:</strong> ${fechaActual}</div>
        <div><strong>CAJERO:</strong> ${vendedor.toUpperCase()}</div>
        <div class="t-divider"></div>
        <div class="t-center t-bold">DATOS DEL CLIENTE</div>
        <div>Nombre: ${cliente}</div>
        <div>CC/NIT: ${cedula}</div>
        <div>Teléfono: ${telefono}</div>
        <div class="t-divider"></div>
        <div class="t-center t-bold">DESCRIPCIÓN DEL EQUIPO</div>
        <div>1x ${equipo.modelo}</div>
        <div>IMEI: ${equipo.imei}</div>
        <div class="t-divider"></div>
        <table>
            <tr><td class="t-left">TOTAL:</td><td class="td-value">${formatCOP(equipo.precio_venta)}</td></tr>
            ${abonoMostrar > 0 ? `
            <tr><td class="t-left">ABONO:</td><td class="td-value">${formatCOP(abonoMostrar)}</td></tr>
            <tr><td class="t-left t-bold">SALDO:</td><td class="td-value t-bold">${formatCOP(saldoMostrar)}</td></tr>` : ''}
            <tr><td class="t-left">MÉTODO:</td><td class="td-value">${equipo.plataforma || 'Contado'}</td></tr>
        </table>
    `;

    if(cuotas > 0) {
        ticketHTML += `
            <div class="t-divider"></div>
            <div class="t-center t-bold">PLAN DE PAGOS</div>
            <div>Cuotas: ${cuotas}</div>
            <div>Valor: $${valorCuota}</div>
            <div>Cada: ${frecuencia} días</div>
        `;
    }

    ticketHTML += `
        <div class="t-divider"></div>
        <div style="font-size: 10px; text-align: justify;">
            <div class="t-center t-bold" style="margin-bottom: 3px;">TÉRMINOS DE GARANTÍA</div>
            Garantía 1 año por defectos de fábrica. NO CUBRE: Golpes, humedad, display roto o mala manipulación. Presentar caja original y factura. Registrar IMEI en 20 días hábiles.
        </div>
        <div class="t-divider"></div>
        <div class="t-center" style="margin-top: 15px;">
            ${firmaHTML}
            <div style="border-top: 1px solid #000; width: 80%; margin: 0 auto;"></div>
            <div style="margin-top: 3px;">Firma Cliente / Comprador</div>
            <div>CC: ${cedula}</div>
        </div>
        <div class="t-center t-bold" style="margin-top: 15px; font-size: 14px;">
            ¡GRACIAS POR SU COMPRA!
        </div>
    </body>
    </html>
    `;

    let ventanaImpresion = window.open('', '', 'width=400,height=600');
    ventanaImpresion.document.write(ticketHTML);
    ventanaImpresion.document.close();
}

// ==========================================
// DESCARGAR EL PDF (A4) PARA WHATSAPP
// ==========================================
window.descargarFacturaHistorica = function(index) {
    const f = facturas[index];
    if(!f) return;

    try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF('p', 'mm', 'a4'); 

        const logoImg = document.querySelector('.bg-logo img');
        if (logoImg) {
            try { 
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = 200; tempCanvas.height = 200;
                const tCtx = tempCanvas.getContext('2d');
                tCtx.fillStyle = "#ffffff";
                tCtx.fillRect(0, 0, 200, 200);
                tCtx.drawImage(logoImg, 0, 0, 200, 200);
                const logoComprimido = tempCanvas.toDataURL('image/jpeg', 0.6);
                doc.addImage(logoComprimido, 'JPEG', 14, 12, 28, 28, 'logo', 'FAST'); 
            } catch(err) {}
        }

        doc.setFont("helvetica", "bold"); doc.setFontSize(26); doc.setTextColor(128, 0, 128); 
        doc.text("CELLSHOPING", 105, 20, { align: 'center' });
        doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(100, 100, 100);
        doc.text("NIT: 16075376", 105, 26, { align: 'center' });
        doc.text("Cra 8 # 5-33 Centro, Fresno - Tolima", 105, 31, { align: 'center' });
        doc.text("Tel: 320 640 00 84", 105, 36, { align: 'center' });

        doc.setFontSize(12); doc.setTextColor(0, 0, 0);
        doc.text("COPIA HISTÓRICA DE FACTURA", 14, 50);
        doc.text(`FECHA DE COMPRA: ${f.fecha_factura}`, 14, 57);

        doc.setDrawColor(255, 102, 0); doc.setLineWidth(0.5); doc.line(14, 62, 196, 62); 
        
        doc.setFontSize(11); doc.text("DATOS DEL CLIENTE:", 14, 70);
        doc.setFontSize(10); doc.setTextColor(50, 50, 50);
        doc.text(`Nombre: ${f.cliente_nombre}`, 14, 77);
        doc.text(`C.C / NIT: ${f.cliente_cedula}`, 14, 83);
        doc.text(`Teléfono: ${f.cliente_telefono}`, 14, 89);

        doc.autoTable({
            startY: 97,
            head: [["Cant.", "Descripción del Equipo", "IMEI", "Plataforma", "Valor Total"]],
            body: [["1", f.modelo, f.imei, f.plataforma, formatCOP(f.precio_total)]],
            theme: 'grid', headStyles: { fillColor: [255, 102, 0] }, styles: { fontSize: 10, cellPadding: 5 }
        });

        let finalY = doc.lastAutoTable.finalY + 5;

        let cuotaR = f.cuota_inicial || 0;
        let cuotaF = f.cuota_fantasma || 0;
        let abonoMostrar = cuotaR + cuotaF;
        let saldoMostrar = f.precio_total - abonoMostrar;

        if (abonoMostrar > 0) {
            doc.setFontSize(10); doc.setFont("helvetica", "bold");
            doc.text(`Valor Total: ${formatCOP(f.precio_total)}`, 130, finalY + 2);
            doc.text(`Cuota Inicial (Abono): ${formatCOP(abonoMostrar)}`, 130, finalY + 8);
            doc.setTextColor(220, 53, 69); 
            doc.text(`Saldo a Financiar: ${formatCOP(saldoMostrar)}`, 130, finalY + 14);
            doc.setTextColor(0, 0, 0); 
            finalY += 22;
        } else {
            doc.setFontSize(10); doc.setFont("helvetica", "bold");
            doc.text(`Total Pagado: ${formatCOP(f.precio_total)}`, 130, finalY + 2);
            finalY += 10;
        }

        if (f.cuotas > 0) {
            doc.setDrawColor(200, 200, 200); doc.setFillColor(245, 245, 245);
            doc.rect(14, finalY, 182, 12, 'FD'); 
            doc.setFontSize(9); doc.setTextColor(0, 0, 0); doc.setFont("helvetica", "bold");
            doc.text("PLAN DE PAGOS:", 18, finalY + 7);
            doc.setFont("helvetica", "normal");
            let textoCredito = `N° Cuotas: ${f.cuotas}    |    Valor Cuota: $${f.valor_cuota}    |    Frecuencia: Cada ${f.frecuencia_dias} días`;
            doc.text(textoCredito, 50, finalY + 7);
            finalY += 20;
        } else {
            finalY += 5;
        }

        doc.setFontSize(11); doc.setTextColor(220, 53, 69); doc.text("TÉRMINOS Y CONDICIONES DE GARANTÍA", 14, finalY);
        doc.setFontSize(9); doc.setTextColor(80, 80, 80);
        const terminos = [
            "1. Garantía válida por un (1) año a partir de la fecha de compra por defectos de fábrica.",
            "2. EXCLUSIONES: La garantía NO cubre daños causados por golpes, humedad, rupturas,",
            "   display dañado, sobrecargas eléctricas o mala manipulación del usuario.",
            "3. REQUISITO INDISPENSABLE: Presentar la caja original del equipo en buen estado y esta factura.",
            "4. REGISTRO DE IMEI: El equipo debe ser registrado ante el operador móvil del cliente en un",
            "   plazo máximo de 20 días hábiles. No hay garantía por bloqueo de NO REGISTRO."
        ];
        let yPos = finalY + 7;
        terminos.forEach(linea => { doc.text(linea, 14, yPos); yPos += 5; });

        doc.setDrawColor(0, 0, 0); doc.setLineWidth(0.3);
        doc.setFont("times", "italic"); doc.setFontSize(16); doc.setTextColor(0, 0, 150); 
        doc.text(f.vendedor, 50, yPos + 27, { align: 'center' });
        
        doc.setFont("times", "italic"); doc.setFontSize(22); doc.setTextColor(0, 0, 0); 
        doc.text(f.cliente_nombre, 160, yPos + 22, { align: 'center' });

        doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(0, 0, 0);
        doc.line(20, yPos + 30, 80, yPos + 30);
        doc.text("Firma Vendedor Autorizado", 50, yPos + 35, { align: 'center' });
        doc.text("CELLSHOPING", 50, yPos + 40, { align: 'center' });

        doc.line(130, yPos + 30, 190, yPos + 30);
        doc.setFont("helvetica", "italic"); doc.setTextColor(150, 150, 150);
        doc.text("Firma Digital", 160, yPos + 27, { align: 'center' });
        doc.setTextColor(0, 0, 0);
        doc.text("Firma Cliente / Comprador", 160, yPos + 35, { align: 'center' });
        doc.setFont("helvetica", "bold"); doc.text(f.cliente_nombre, 160, yPos + 40, { align: 'center' }); 
        doc.setFont("helvetica", "normal"); doc.text(`C.C: ${f.cliente_cedula}`, 160, yPos + 45, { align: 'center' }); 

        const nombreArchivo = `Factura_${f.cliente_nombre.replace(/ /g, "_")}_${f.modelo}.pdf`;
        doc.save(nombreArchivo);
        
    } catch (error) {
        mostrarAlerta('Error del Sistema', 'No se pudo descargar el PDF.', 'error');
    }
};