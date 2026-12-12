export class MetaApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'MetaApiError';
    this.status = status;
    this.details = details;
  }
}

export function createMetaApi(config, fetchImpl = globalThis.fetch) {
  if (!fetchImpl) {
    throw new Error('This Node.js version does not provide fetch');
  }

  const baseUrl = `https://graph.facebook.com/${config.metaApiVersion}/${config.metaPhoneNumberId}/messages`;

  async function send(payload) {
    if (!config.metaAccessToken || !config.metaPhoneNumberId) {
      throw new Error('META_ACCESS_TOKEN and META_PHONE_NUMBER_ID are required');
    }

    const response = await fetchImpl(baseUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.metaAccessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new MetaApiError(
        `Meta API returned ${response.status}`,
        response.status,
        body,
      );
    }

    return body;
  }

  return {
    sendText(to, text) {
      return send({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'text',
        text: { preview_url: false, body: text },
      });
    },

    sendButtons(to, body, buttons) {
      return send({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'interactive',
        interactive: {
          type: 'button',
          body: { text: body },
          action: {
            buttons: buttons.map((button) => ({
              type: 'reply',
              reply: { id: button.id, title: button.title },
            })),
          },
        },
      });
    },

    sendList(to, body, buttonText, rows) {
      return send({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'interactive',
        interactive: {
          type: 'list',
          body: { text: body },
          action: {
            button: buttonText,
            sections: [{ title: 'Opciones', rows }],
          },
        },
      });
    },
  };
}
