const MAIN_MENU = [
  { id: 'sales', title: 'Ventas' },
  { id: 'support', title: 'Soporte' },
  { id: 'human', title: 'Hablar con asesor' },
];

const SUPPORT_ROWS = [
  {
    id: 'support_technical',
    title: 'Problema técnico',
    description: 'Errores, acceso o funcionamiento',
  },
  {
    id: 'support_billing',
    title: 'Facturación',
    description: 'Pagos, factura o renovación',
  },
  {
    id: 'support_account',
    title: 'Mi cuenta',
    description: 'Usuarios, permisos o configuración',
  },
];

function extractMessage(webhookMessage) {
  const { from, text, interactive } = webhookMessage;
  if (!from) return null;

  if (interactive?.type === 'button_reply') {
    return {
      phone: from,
      type: 'interactive',
      id: interactive.button_reply.id,
      text: interactive.button_reply.title,
    };
  }

  if (interactive?.type === 'list_reply') {
    return {
      phone: from,
      type: 'interactive',
      id: interactive.list_reply.id,
      text: interactive.list_reply.title,
    };
  }

  if (text?.body) {
    return { phone: from, type: 'text', text: text.body.trim() };
  }

  return null;
}

export function createBot(api, store) {
  async function sendMainMenu(phone) {
    await api.sendButtons(
      phone,
      'Hola. Soy el asistente empresarial. ¿Qué necesitas?',
      MAIN_MENU,
    );
  }

  async function handleMessage(message) {
    const current = await store.get(message.phone);
    const normalized = message.text.toLowerCase();

    if (
      normalized === 'inicio' ||
      normalized === 'menu' ||
      normalized === 'menú' ||
      normalized === 'hola'
    ) {
      await store.set(message.phone, { state: 'menu' });
      await sendMainMenu(message.phone);
      return;
    }

    if (message.type === 'interactive') {
      if (message.id === 'sales') {
        await store.set(message.phone, { state: 'awaiting_sales' });
        await api.sendText(
          message.phone,
          'Perfecto. Indica el nombre de tu empresa y el servicio que te interesa.',
        );
        return;
      }

      if (message.id === 'support') {
        await store.set(message.phone, { state: 'support' });
        await api.sendList(
          message.phone,
          'Selecciona el tipo de soporte que necesitas.',
          'Ver opciones',
          SUPPORT_ROWS,
        );
        return;
      }

      if (message.id === 'human') {
        await store.set(message.phone, { state: 'human_handoff' });
        await api.sendText(
          message.phone,
          'Tu conversación fue enviada a un asesor. Te contactaremos pronto.',
        );
        return;
      }

      if (message.id.startsWith('support_')) {
        await store.set(message.phone, { state: 'human_handoff' });
        await api.sendText(
          message.phone,
          'Caso registrado. Un asesor revisará el detalle y te responderá.',
        );
        return;
      }
    }

    if (current.state === 'awaiting_sales') {
      await store.set(message.phone, { state: 'human_handoff', lead: message.text });
      await api.sendText(
        message.phone,
        'Gracias. Un asesor comercial revisará tu solicitud y te contactará.',
      );
      return;
    }

    await sendMainMenu(message.phone);
  }

  return {
    extractMessage,
    handleMessage,
  };
}
