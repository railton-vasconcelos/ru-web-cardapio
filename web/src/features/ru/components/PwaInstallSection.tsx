import { Check, Download, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { usePwaInstall } from '../hooks/usePwaInstall';

export function PwaInstallSection() {
  const { canPromptInstall, isInstalled, isIosSafari, promptInstall } = usePwaInstall();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleInstall = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') setStatusMsg('Adicionado à tela inicial.');
    else if (outcome === 'dismissed') setStatusMsg('Instalação cancelada.');
  };

  return (
    <section className="ru-pwa-strip" aria-label="Instalar aplicativo no celular">
      <div className="ru-pwa-info">
        <Smartphone size={18} strokeWidth={1.75} className="ru-pwa-lead-icon" aria-hidden="true" />
        <p>
          <strong>Use como aplicativo no celular.</strong> Instala direto pelo navegador — sem loja
          de apps, sem coleta de dados pessoais e abre offline com o último cardápio salvo.
        </p>
      </div>

      <div className="ru-pwa-right">
        {isInstalled ? (
          <span className="ru-pwa-done">
            <Check size={15} strokeWidth={2.2} aria-hidden="true" />
            Instalado
          </span>
        ) : canPromptInstall ? (
          <button type="button" className="ru-pwa-btn" onClick={handleInstall}>
            <Download size={15} strokeWidth={2} aria-hidden="true" />
            <span>Instalar app</span>
          </button>
        ) : isIosSafari ? (
          <span className="ru-pwa-tip">
            No Safari: toque em <strong>Compartilhar</strong> e em{' '}
            <strong>Adicionar à Tela de Início</strong>.
          </span>
        ) : (
          <span className="ru-pwa-tip">
            No menu do navegador, escolha <strong>Instalar aplicativo</strong>.
          </span>
        )}
        {statusMsg && <span className="ru-pwa-msg">{statusMsg}</span>}
      </div>
    </section>
  );
}
