#!/usr/bin/env bash
# Corre toda la regresión de la demo con Chromium real (Playwright). Uso: bash pruebas/run_all.sh
cd "$(dirname "$0")" || exit 1
rc=0
for f in t1_ventas t2_acopio t3_stock t4_finanzas t5_pantallas t6_reset; do python3 "$f.py" || rc=1; done
exit $rc
