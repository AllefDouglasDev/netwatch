import { exec } from 'child_process';

function notify(title, message, sound = 'default') {
  const script = `display notification "${message}" with title "${title}" sound name "${sound}"`;

  exec(`osascript -e '${script}'`, (error) => {
    if (error) {
      console.error(`Erro ao enviar notificação: ${error.message}`);
    }
  });
}

export function notifyOffline() {
  notify('Conexão Perdida', 'Você está sem internet', 'Basso');
}

export function notifyOnline() {
  notify('Conexão Restaurada', 'A internet voltou', 'Ping');
}
