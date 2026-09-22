// Alerte minime (securitate/10-owner-ops-checklist.md sectiunea I) trimise pe Telegram.
// Fara TELEGRAM_BOT_TOKEN/TELEGRAM_CHAT_ID setate, functia nu face nimic (silent no-op) -
// nu blocheaza fluxul normal daca alertele nu sunt configurate (ex. alt mediu/dev fresh).
export async function sendTelegramAlert(message: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return;
  }

  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: message }),
    });
  } catch {
    // Alertarea nu trebuie sa arunce - o alerta esuata nu poate sa strice fluxul principal.
  }
}
