<?php
/**
 * Formulario de contacto de clagambinoa.cl
 *
 * Recibe nombre, email y mensaje por POST y los envía con mail() de PHP
 * (disponible en cPanel). Responde JSON para que la página muestre la
 * confirmación sin recargar; si JavaScript está desactivado, redirige.
 *
 * Seguridad (ver informe de hardening):
 *  - Solo POST, solo desde el propio sitio (chequeo de Origin/Referer = anti-CSRF).
 *  - Límite de cuerpo (16 KB) y de largo por campo.
 *  - Campo trampa para bots.
 *  - Límite de envíos por IP (no por sesión, que se evade borrando cookies):
 *    1 cada 60 s y 5 por hora. La IP se guarda como hash, nunca en claro,
 *    fuera de la carpeta pública y se descarta a la hora.
 *  - Limpieza de saltos de línea y caracteres de control (evita inyección de
 *    cabeceras de correo). El correo es texto plano: no se interpreta HTML.
 *  - Sin cookies ni sesiones: no se guardan datos personales en el servidor.
 *  - Direcciones configurables fuera del código público (config opcional).
 */

declare(strict_types=1);

// Configuración: si existe ../config/contacto.php (fuera de public_html) se usa.
$config = [
    'destino'   => 'contacto@clagambinoa.cl',
    'remitente' => 'no-reply@clagambinoa.cl',
    'origenes'  => ['https://clagambinoa.cl', 'https://www.clagambinoa.cl'],
];
$archivoConfig = dirname(__DIR__) . '/config/contacto.php';
if (is_file($archivoConfig)) {
    $config = array_replace($config, (array) require $archivoConfig);
}

header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
header_remove('X-Powered-By');

$quiereJson = strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false;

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

// 1. Método
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    responder(false, 'Método no permitido.', 405, $quiereJson);
}

// 2. Origen (anti-CSRF). Los navegadores envían Origin en todo POST;
//    si falta, se acepta solo un Referer del propio sitio.
$origen = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origen === '' && !empty($_SERVER['HTTP_REFERER'])) {
    $p = parse_url((string) $_SERVER['HTTP_REFERER']);
    $origen = isset($p['scheme'], $p['host']) ? $p['scheme'] . '://' . $p['host'] : '';
}
if (!in_array($origen, $config['origenes'], true)) {
    responder(false, 'Solicitud no permitida.', 403, $quiereJson);
}

// 3. Tamaño del cuerpo
if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 16384) {
    responder(false, 'El mensaje es demasiado largo.', 413, $quiereJson);
}

// 4. Bot: rellenó el campo oculto. Respondemos "ok" para no darle pistas.
if (!empty($_POST['empresa'])) {
    responder(true, 'Mensaje enviado.', 200, $quiereJson);
}

// 5. Límite por IP (archivo en carpeta temporal privada, IP como hash)
function limiteSuperado(string $ip): bool
{
    $dir = dirname(__DIR__) . '/tmp/contacto';
    if (!is_dir($dir) && !@mkdir($dir, 0700, true)) {
        $dir = sys_get_temp_dir() . '/clagambinoa-contacto';
        if (!is_dir($dir)) { @mkdir($dir, 0700, true); }
    }
    $archivo = $dir . '/' . hash('sha256', 'clagambinoa|' . $ip) . '.json';
    $ahora = time();
    $fh = @fopen($archivo, 'c+');
    if ($fh === false) { return false; } // si no se puede registrar, no bloquear al usuario
    flock($fh, LOCK_EX);
    $marcas = json_decode((string) stream_get_contents($fh), true);
    $marcas = array_values(array_filter(is_array($marcas) ? $marcas : [], static fn($t) => is_int($t) && $ahora - $t < 3600));
    $superado = ($marcas && $ahora - max($marcas) < 60) || count($marcas) >= 5;
    if (!$superado) { $marcas[] = $ahora; }
    ftruncate($fh, 0); rewind($fh);
    fwrite($fh, json_encode($marcas));
    flock($fh, LOCK_UN); fclose($fh);
    return $superado;
}

// 6. Validación y limpieza
$unaLinea = static fn(string $s): string => trim((string) preg_replace('/[\x00-\x1F\x7F\x{2028}\x{2029}]+/u', ' ', $s));
$texto    = static fn(string $s): string => trim((string) preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]+/u', '', $s));

$nombre  = $unaLinea((string) ($_POST['nombre'] ?? ''));
$email   = $unaLinea((string) ($_POST['email'] ?? ''));
$mensaje = $texto((string) ($_POST['mensaje'] ?? ''));

if ($nombre === '' || mb_strlen($nombre) > 100) {
    responder(false, 'Escribe tu nombre.', 422, $quiereJson);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 150) {
    responder(false, 'El correo no parece válido.', 422, $quiereJson);
}
if ($mensaje === '' || mb_strlen($mensaje) > 3000) {
    responder(false, 'Escribe un mensaje (máximo 3000 caracteres).', 422, $quiereJson);
}

// Se cuenta solo tras validar: los intentos inválidos no consumen cupo.
if (limiteSuperado((string) ($_SERVER['REMOTE_ADDR'] ?? ''))) {
    header('Retry-After: 60');
    responder(false, 'Espera un minuto antes de enviar otro mensaje.', 429, $quiereJson);
}

// 7. Envío (texto plano, asunto codificado, remitente fijo del dominio)
$asunto = '=?UTF-8?B?' . base64_encode('Portafolio: mensaje de ' . $nombre) . '?=';
$cuerpo = "Nombre: {$nombre}\nCorreo: {$email}\n\n{$mensaje}\n";
$cabeceras = implode("\r\n", [
    'From: Portafolio <' . $config['remitente'] . '>',
    'Reply-To: ' . $email,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
]);

if (mail($config['destino'], $asunto, $cuerpo, $cabeceras, '-f' . $config['remitente'])) {
    responder(true, 'Mensaje enviado.', 200, $quiereJson);
}

error_log('contacto.php: mail() falló'); // sin datos personales en el log
responder(false, 'No se pudo enviar. Escríbeme a ' . $config['destino'] . '.', 500, $quiereJson);
