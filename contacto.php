<?php
/**
 * Formulario de contacto de clagambinoa.cl
 *
 * Recibe nombre, email y mensaje por POST y los envía con mail() de PHP
 * (disponible en cPanel). Responde JSON para que la página muestre la
 * confirmación sin recargar; si JavaScript está desactivado, redirige.
 *
 * Protecciones: campo trampa para bots, límite de 1 envío cada 60 s por
 * sesión, validación y limpieza de cabeceras para evitar inyección.
 */

declare(strict_types=1);

const DESTINO   = 'contacto@clagambinoa.cl';
const REMITENTE = 'no-responder@clagambinoa.cl'; // debe ser una cuenta del dominio

session_start();

$quiereJson = str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json');

function responder(bool $ok, string $mensaje, int $codigo, bool $json): void
{
    http_response_code($codigo);
    if ($json) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'message' => $mensaje], JSON_UNESCAPED_UNICODE);
    } else {
        header('Location: /#contacto');
    }
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    responder(false, 'Método no permitido.', 405, $quiereJson);
}

// Bot: rellenó el campo oculto. Respondemos "ok" para no darle pistas.
if (!empty($_POST['empresa'])) {
    responder(true, 'Mensaje enviado.', 200, $quiereJson);
}

$ahora = time();
if (isset($_SESSION['ultimo_envio']) && $ahora - $_SESSION['ultimo_envio'] < 60) {
    responder(false, 'Espera un minuto antes de enviar otro mensaje.', 429, $quiereJson);
}

$limpiar = static fn(string $s): string => trim(str_replace(["\r", "\n", "%0a", "%0d"], ' ', $s));

$nombre  = $limpiar((string)($_POST['nombre'] ?? ''));
$email   = $limpiar((string)($_POST['email'] ?? ''));
$mensaje = trim((string)($_POST['mensaje'] ?? ''));

if ($nombre === '' || mb_strlen($nombre) > 100) {
    responder(false, 'Escribe tu nombre.', 422, $quiereJson);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 150) {
    responder(false, 'El correo no parece válido.', 422, $quiereJson);
}
if ($mensaje === '' || mb_strlen($mensaje) > 3000) {
    responder(false, 'Escribe un mensaje (máximo 3000 caracteres).', 422, $quiereJson);
}

$asunto = '=?UTF-8?B?' . base64_encode('Portafolio: mensaje de ' . $nombre) . '?=';
$cuerpo = "Nombre: {$nombre}\nCorreo: {$email}\n\n{$mensaje}\n";
$cabeceras = implode("\r\n", [
    'From: Portafolio <' . REMITENTE . '>',
    'Reply-To: ' . $email,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
]);

if (mail(DESTINO, $asunto, $cuerpo, $cabeceras, '-f' . REMITENTE)) {
    $_SESSION['ultimo_envio'] = $ahora;
    responder(true, 'Mensaje enviado.', 200, $quiereJson);
}

responder(false, 'No se pudo enviar. Escríbeme a ' . DESTINO . '.', 500, $quiereJson);
