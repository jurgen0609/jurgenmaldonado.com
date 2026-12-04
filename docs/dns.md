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

Todavía no hay registros para la web: el sitio se sirve en `workers.dev` hasta S3, cuando se agrega el
dominio propio al Worker (Cloudflare crea los registros) y la redirección 301 de `www`.

## Cómo comprobarlo

```powershell
Resolve-DnsName jurgenmaldonado.com -Type NS
Resolve-DnsName jurgenmaldonado.com -Type MX
Resolve-DnsName jurgenmaldonado.com -Type TXT
Resolve-DnsName _dmarc.jurgenmaldonado.com -Type TXT
Resolve-DnsName cf2024-1._domainkey.jurgenmaldonado.com -Type TXT
```
