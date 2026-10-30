#!/usr/bin/env python3
"""Arma index.html de «Corralón Salta» a partir del motor de Sistema VB (base-vb.html) + los módulos del rubro (c0…c7).
Uso:  python3 build_corralon.py [base-vb.html] [salida index.html]
La base es el HTML ensamblado de la demo de Kini Distribuidora (mismo motor: ventas, cuenta corriente, cajas, mayorista)."""
import base64, re, sys, datetime, pathlib

HERE = pathlib.Path(__file__).resolve().parent
base = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / 'base-vb.html'
out = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else HERE.parent / 'index.html'
t = base.read_text(encoding='utf-8')


def sub1(old, new, what, count=1):
    """reemplazo exacto: falla si el texto esperado no está (así un cambio del motor no pasa desapercibido)"""
    global t
    n = t.count(old)
    if n != count:
        sys.exit(f'[build] «{what}»: se esperaban {count} coincidencia(s) y hay {n}')
    t = t.replace(old, new)


# ---------- logo propio (SVG original) ----------
LOGO = ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 128 128'><rect width='128' height='128' rx='26' fill='#242220'/>"
        "<path d='M20 92 64 30l44 62z' fill='none' stroke='#5fd33a' stroke-width='7' stroke-linejoin='round'/>"
        "<rect x='38' y='92' width='52' height='9' rx='3' fill='#c9963e'/>"
        "<rect x='46' y='70' width='36' height='9' rx='3' fill='#c9963e'/><rect x='54' y='48' width='20' height='9' rx='3' fill='#c9963e'/></svg>")
LOGO_URI = 'data:image/svg+xml;base64,' + base64.b64encode(LOGO.encode()).decode()

# ---------- cabecera ----------
ver = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M UTC')
t = re.sub(r'<title>[^<]*</title>', '<title>Corralón Salta · Demo</title>', t, count=1)
t = re.sub(r'window\.RAVE_BUILD=\{[^}]*\};',
           'window.RAVE_BUILD={"ver": "%s", "variant": "demo", "db": "rave-corralon-demo-v1", "publicUrl": "https://raveholding.github.io/CorralonSaltaDemo/", "profile": "corralon"};' % ver, t, count=1)
t = re.sub(r'(<link rel="icon" href=")data:image/svg\+xml[^"]*(")', lambda m: m.group(1) + LOGO_URI + m.group(2), t, count=1)

# ---------- imágenes del catálogo anterior (bebidas) y logos de Kini ----------
t, n = re.subn(r'const IMGS=\{.*?\};\n', 'const IMGS={};\n', t, count=1, flags=re.S)
assert n == 1, 'IMGS'
for name in ('LOGO_MENU', 'LOGO_TICKET'):
    t, n = re.subn(r'const %s="data:image/[^"]*";' % name, 'const %s="%s";' % (name, LOGO_URI), t, count=1)
    assert n == 1, name
t, n = re.subn(r'(class=\\"logo\\" src=\\")data:image/[^\\]*(\\")', lambda m: m.group(1) + LOGO_URI + m.group(2), t)
assert n >= 1, 'logo del menú público'

# ---------- nombre ----------
for old, new in (('Kini Distribuidora', 'Corralón Salta'), ('KINI DISTRIBUIDORA', 'CORRALÓN SALTA'), ('KiniDistribuidoraDemo', 'CorralonSaltaDemo'),
                 ('Sistema Kini', 'Sistema VB'), ('Club Kini', 'Club Corralón'), ('>KINI<', '>CORRALÓN<'), ('alt=\\"Kini\\"', 'alt=\\"Corralón Salta\\"')):
    t = t.replace(old, new)
t = re.sub(r'\bKini\b', 'Corralón', t)
t = t.replace('Almacén y Licorería', 'Materiales para la construcción')
t = t.replace('ADMIN · 1234 / Supervisor · 1111 / Mostrador · 0000', 'ADMIN · 1234 / Supervisor · 1111 / Mostrador · 0000 / Vendedor · 2222 / Depósito · 3333')


# ---------- textos legales del rubro anterior (alcohol/tabaco) → entrega de materiales ----------
t, n = re.subn(r"\{id:'alcohol',title:'Venta de alcohol y tabaco',titleEn:'Alcohol and tobacco sales',text:\n`.*?`\},",
               "{id:'alcohol',title:'Entrega y retiro de materiales',titleEn:'Delivery and pick-up of materials',text:\n`**Entrega y descarga**\n[Completar con la política del corralón: horarios de entrega, quién descarga, acceso al lugar de descarga y responsabilidad del cliente.]\n\n**Retiro en el corralón**\n[Completar: horarios de retiro y control de la mercadería al cargar.]`},", t, count=1, flags=re.S)
assert n == 1, 'doc legal de alcohol'
sub1(" Prohibida la venta de alcohol y tabaco a menores de 18 años. Beber con moderación.", "", 'pie legal del ticket')


for old in (" y el <b>tabaco queda excluido</b> de descuentos y promociones [VERIFICAR Ley 26.687]", " Los productos de tabaco no participan de descuentos ni promociones [VERIFICAR Ley 26.687]."):
    sub1(old, "", 'texto de tabaco')
t, n = re.subn(r"^ \['(?:Control de edad al entrar al menú|Tabaco: sin descuentos ni promociones)[^\n]*\],?\n", "", t, flags=re.M)
assert n == 2, 'items de la lista legal: %d' % n

# ---------- perfiles, permisos y roles ----------
sub1("customers_admin:'Clientes: datos sensibles, baja y eliminación'};",
     "customers_admin:'Clientes: datos sensibles, baja y eliminación',discount_auth:'Autorizar descuentos mayores al tope',corr_depo:'Depósito, remitos, mermas y hoja de ruta'};", 'PERMS')
sub1("'audit_read','pay_detail_edit'].concat(IS_CLIENT", "'audit_read','pay_detail_edit','discount_auth','corr_depo'].concat(IS_CLIENT", 'rol supervisor')
sub1("mostrador:['sell','cash_mov','tasks','customers'],operador:['sell']}",
     "mostrador:['sell','cash_mov','tasks','customers'],vendedor:['sell','tasks','customers'],deposito:['corr_depo','tasks','purchases'],operador:['sell']}", 'roles nuevos')
sub1("if(typeof isKiniBuild==='function'&&isKiniBuild())kiniBase(r);return r;};",
     "if(typeof isKiniBuild==='function'&&isKiniBuild())kiniBase(r);if(typeof isCorralonBuild==='function'&&isCorralonBuild())corrBase(r);return r;};", 'DEF')
sub1("function bizMigrate(st){if(!st.cfg)return;if(typeof isKiniBuild==='function'&&isKiniBuild()){",
     "function bizMigrate(st){if(!st.cfg)return;if(typeof isCorralonBuild==='function'&&isCorralonBuild()){st.cfg.biz='owner';st.cfg.bizLocked=1;}else if(typeof isKiniBuild==='function'&&isKiniBuild()){", 'bizMigrate')
sub1("d.cfg.comboSeeded=1;d.cfg.kiniSeeded=1;d.cfg.emptyStart=1;return d;}",
     "d.cfg.comboSeeded=1;d.cfg.kiniSeeded=1;d.cfg.corrSeeded=1;if(d.corr)d.corr=corrState();d.cfg.emptyStart=1;return d;}", 'emptyState')
sub1("if(isKiniBuild()||d.cfg.biz==='owner')d.rubros.push", "if(isKiniBuild()||isCorralonBuild()||d.cfg.biz==='owner')d.rubros.push", 'emptyState rubro')
sub1("if(typeof kiniExtras==='function')kiniExtras();}", "if(typeof kiniExtras==='function')kiniExtras();if(typeof corrExtras==='function')corrExtras();}", 'demoExtras')
sub1("if(typeof kiniSeedAsync==='function')await kiniSeedAsync();audit('RESET_DEMO'", "if(typeof kiniSeedAsync==='function')await kiniSeedAsync();if(typeof corrSeedAsync==='function')await corrSeedAsync();audit('RESET_DEMO'", 'resetDemo')
sub1("if(typeof kiniSeedAsync==='function'){try{await kiniSeedAsync();}catch(e){}}",
     "if(typeof kiniSeedAsync==='function'){try{await kiniSeedAsync();}catch(e){}}if(typeof corrSeedAsync==='function'){try{await corrSeedAsync();}catch(e){}}", 'arranque')

# ---------- módulos del rubro ----------
parts = ['c0-base.js', 'c1-core.js', 'c2-ventas.js', 'c3-logistica.js', 'c4-stock.js', 'c5-finanzas.js', 'c6-reportes.js', 'c7-seed.js']
mod = '\n'.join((HERE / p).read_text(encoding='utf-8') for p in parts)
mod += """
/* ---- enganche final: ganchos sobre el núcleo y menú lateral ---- */
if(isCorralonBuild()){corrHooks();
 {const i=NAV.findIndex(x=>x[0]==='proveedores');NAV.splice(i+1,0,['cpres','Corralón'],['cacop','Corralón'],['cent','Corralón'],['cdep','Corralón'],['crepo','Corralón'],['ccta','Corralón'],['cfin','Corralón'],['crep','Corralón']);}
}
else{['cpres','cacop','cent','cdep','crepo','ccta','cfin','crep'].forEach(k=>{delete SCREENS[k];});}
"""
sub1('/* ================= ARRANQUE ================= */', '/* ===== CORRALÓN SALTA: módulos del rubro ===== */\n' + mod + '\n/* ================= ARRANQUE ================= */', 'punto de inserción')

out.write_text(t, encoding='utf-8')
print('[build] listo:', out, len(t), 'bytes · compilación', ver)
