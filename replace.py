import re

with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()

html = html.replace('💬 Cotizar por WhatsApp', '🛒 Agregar al Carrito')
html = html.replace('Cotizar por WhatsApp <span class="arrow">', 'Ver Productos <span class="arrow">')
html = html.replace('💬 Cotizar', '🛒 Mi Carrito')
html = html.replace('💬 Iniciar Cotización', '🛒 Iniciar Pedido')
html = html.replace('Cotiza en segundos', 'Compra en segundos')
html = html.replace('Cotiza por WhatsApp', 'Compra por WhatsApp')

# Also fix the navbar link from WhatsApp to Cart anchor or just hash
html = html.replace('href="https://wa.me/50252161532?text=Hola!%20Quiero%20cotizar%20accesorios"', 'href="#tienda" onclick="openCart()"')

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html)
