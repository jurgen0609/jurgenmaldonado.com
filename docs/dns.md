# DNS de jurgenmaldonado.com

El dominio está registrado en Cloudflare Registrar y su zona vive en Cloudflare. Este archivo anota
cada registro y para qué está, leído con `Resolve-DnsName` el 2026-12-04. Los registros se cambian en el
panel de Cloudflare y se anotan aquí en el mismo cambio.

## Registro

| Dato        | Valor                                                                  |
| ----------- | ---------------------------------------------------------------------- |
| Registrador | Cloudflare Registrar, renovación automática y bloqueo de transferencia |
| Vencimiento | 2027-12-04                                                             |
| WHOIS       | redactado (valor por defecto de Cloudflare)                            |
| Nameservers | `brynne.ns.cloudflare.com` y `duke.ns.cloudflare.com`                  |

## Correo: Email Routing

El dominio solo recibe correo. `contacto@jurgenmaldonado.com` se reenvía a un buzón personal
verificado en Cloudflare, que no se publica. El catch-all está desactivado: cualquier otra dirección
rebota.

| Tipo | Nombre                | Valor                                                           | Para qué                                                                |
| ---- | --------------------- | --------------------------------------------------------------- | ----------------------------------------------------------------------- |
| MX   | `@`                   | `route1.mx.cloudflare.net` (84)                                 | entrada de Email Routing                                                |
| MX   | `@`                   | `route2.mx.cloudflare.net` (77)                                 | entrada de Email Routing                                                |
| MX   | `@`                   | `route3.mx.cloudflare.net` (13)                                 | entrada de Email Routing                                                |
| TXT  | `@`                   | `v=spf1 include:_spf.mx.cloudflare.net ~all`                    | SPF: autoriza a Cloudflare a reenviar en nombre del dominio             |
| TXT  | `cf2024-1._domainkey` | `v=DKIM1; h=sha256; k=rsa; p=...` (clave pública de Cloudflare) | DKIM del reenvío                                                        |
| TXT  | `_dmarc`              | `v=DMARC1; p=none; rua=mailto:...`                              | DMARC en observación, con los reportes a DMARC Management de Cloudflare |

`p=none` es a propósito: el dominio no envía correo propio. La política sube a `quarantine` cuando se
contrate un servicio de envío y sus registros pasen DMARC.

## Web

El apex es el sitio, servido por el Worker `jurgenmaldonado-com` como Custom Domain; `www` solo redirige
(ADR 0015 del sitio). El registro del apex lo crea y lo administra Workers al desplegar: no se edita a mano.

| Tipo   | Nombre | Valor                                 | Proxy | Para qué                                                           |
| ------ | ------ | ------------------------------------- | ----- | ------------------------------------------------------------------ |
| Worker | `@`    | `jurgenmaldonado-com` (Custom Domain) | sí    | el sitio, con su certificado; lo crea `routes` de `wrangler.jsonc` |
| AAAA   | `www`  | `100::`                               | sí    | dirección de descarte: solo para que la zona vea y redirija `www`  |

Reglas de la zona para la web:

| Regla                      | Qué hace                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------ |
| Redirect Rule `www a raíz` | `https://www.jurgenmaldonado.com/*` a `https://jurgenmaldonado.com/${1}`, 301, conserva la query |
| Web Analytics (automático) | la zona inyecta el beacon en el HTML del dominio; `workers.dev` no lo lleva                      |

`jurgenmaldonado-com.jurgenmaldonado.workers.dev` sigue activo para las vistas previas de los PR, con
`X-Robots-Tag: noindex` desde `_headers`.

Ajustes de la zona que el sitio necesita, revisados el 2026-12-06. Los que no tenían el valor de esta tabla se
cambiaron ese día; los demás ya estaban así.

| Ajuste                     | Valor | Por qué                                                                                     |
| -------------------------- | ----- | ------------------------------------------------------------------------------------------- |
| Always Use HTTPS           | on    | `http://` responde 301 a `https://` (cambiado; antes off)                                   |
| Email Address Obfuscation  | off   | si no, reescribe el `contacto@` del pie e inyecta un script en el HTML (cambiado; antes on) |
| Minimum TLS Version        | 1.2   | TLS 1.0 y 1.1 están obsoletos (cambiado; antes 1.0)                                         |
| Rocket Loader              | off   | reescribe los `<script>` y rompe las huellas de la CSP                                      |
| Speed Brain, Fonts, minify | off   | no alteran el HTML ni suman cabeceras                                                       |
| Bloqueo de bots de IA      | off   | el sitio declara su propio `robots.txt`                                                     |
| robots.txt administrado    | off   | Cloudflare no reescribe `robots.txt`                                                        |
| HSTS de la zona            | off   | el HSTS lo declara `_headers` (ADR 0005)                                                    |

## Cómo comprobarlo

```powershell
Resolve-DnsName jurgenmaldonado.com -Type NS
Resolve-DnsName jurgenmaldonado.com -Type MX
Resolve-DnsName jurgenmaldonado.com -Type TXT
Resolve-DnsName _dmarc.jurgenmaldonado.com -Type TXT
Resolve-DnsName cf2024-1._domainkey.jurgenmaldonado.com -Type TXT
Resolve-DnsName jurgenmaldonado.com -Type AAAA
Resolve-DnsName www.jurgenmaldonado.com -Type AAAA
curl.exe -sI https://www.jurgenmaldonado.com/es/?x=1   # 301 a https://jurgenmaldonado.com/es/?x=1
```
