#!/bin/bash

echo "🚀 Iniciando sistema completo..."
echo ""

# Verificar que estamos en el directorio correcto
if [ ! -f "package.json" ]; then
    echo "❌ Error: Debes ejecutar este script desde la raíz del proyecto"
    exit 1
fi

# Iniciar backend
echo "📦 Iniciando backend..."
npm run dev > /tmp/backend.log 2>&1 &
BACKEND_PID=$!
echo "   ✅ Backend iniciado (PID: $BACKEND_PID)"
echo "   📋 Logs: tail -f /tmp/backend.log"

# Esperar a que el backend esté listo
echo "⏳ Esperando a que el backend esté listo..."
sleep 5

# Verificar backend
if ! curl -s http://localhost:3000/health > /dev/null; then
    echo "❌ El backend no está respondiendo"
    kill $BACKEND_PID 2>/dev/null
    exit 1
fi

echo "✅ Backend funcionando"
echo ""

# Iniciar frontend
echo "🎨 Iniciando frontend..."
cd frontend
npm run dev > /tmp/frontend.log 2>&1 &
FRONTEND_PID=$!
cd ..
echo "   ✅ Frontend iniciado (PID: $FRONTEND_PID)"
echo "   📋 Logs: tail -f /tmp/frontend.log"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ Sistema iniciado correctamente!"
echo ""
echo "📱 Frontend: http://localhost:5173"
echo "🔧 Backend:  http://localhost:3000"
echo ""
echo "⚠️  Presiona Ctrl+C para detener todo"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Función para limpiar al salir
cleanup() {
    echo ""
    echo "🛑 Deteniendo servicios..."
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    echo "✅ Todo detenido"
    exit 0
}

trap cleanup SIGINT SIGTERM

# Esperar indefinidamente
wait
