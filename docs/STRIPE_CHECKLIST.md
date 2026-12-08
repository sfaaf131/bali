# Lista de activación de Stripe (diferida)

Stripe y los pagos en vivo **no están activos**. Esta lista describe lo que haría falta cuando la persona propietaria lo apruebe de forma expresa. Mientras tanto, `src/platform/billing-provider.ts` devuelve `status: 'deferred'` en todas las operaciones de cobro.

## Antes de empezar
- [ ] Aprobación explícita de la persona propietaria y revisión de condiciones, impuestos y facturación.
- [ ] Cuenta de Stripe verificada y modo de pruebas funcionando de extremo a extremo antes de pasar a producción.

## Productos y precios
- [ ] Un producto por plan de `PLAN_HYPOTHESES` (Creador, Pro, Estudio) con su precio mensual. El plan Comunidad no se cobra.
- [ ] Guardar los identificadores de precio en configuración de servidor, nunca en el navegador.

## Sesión de pago en el servidor
- [ ] Endpoint de servidor que crea la sesión de Checkout con el precio elegido y devuelve solo la URL.
- [ ] Validar plan y correo en el servidor; no confiar en importes enviados desde el cliente.
- [ ] URLs de éxito y cancelación dentro de los orígenes permitidos.

## Webhooks
- [ ] Endpoint que lee el cuerpo sin procesar y verifica la firma HMAC de Stripe con `STRIPE_WEBHOOK_SECRET` antes de hacer nada.
- [ ] Tabla de eventos con el identificador del evento como clave única, para procesar cada evento una sola vez (idempotencia).
- [ ] Manejar al menos: `checkout.session.completed`, `invoice.paid`, `customer.subscription.updated` y `customer.subscription.deleted`.
- [ ] Actualizar el estado de la suscripción y los créditos mediante el libro idempotente de `billing.ts`.

## Portal de facturación
- [ ] Sesión del Billing Portal creada en el servidor para cambiar de plan, actualizar el método de pago y cancelar.

## Impuestos y facturas
- [ ] Configurar el cálculo de impuestos y las facturas con los datos fiscales correctos.

## Variables de entorno
- [ ] `STRIPE_SECRET_KEY` y `STRIPE_WEBHOOK_SECRET` solo en el servidor (ver `.env.example`).

## Reversión
- [ ] Un interruptor de configuración que vuelva a `DEFERRED_BILLING_PROVIDER` sin desplegar código nuevo.
- [ ] Plan de reembolsos y de acceso en caso de fallo, probado en modo de pruebas.
