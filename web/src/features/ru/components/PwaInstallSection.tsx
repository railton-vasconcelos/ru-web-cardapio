import { CheckCircle2, Download, ShieldCheck, Smartphone, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { usePwaInstall } from '../hooks/usePwaInstall';

export function PwaInstallSection() {
  const { canPromptInstall, isInstalled, isIosSafari, promptInstall } = usePwaInstall();
  const [installMessage, setInstallMessage] = useState<string | null>(null);

  const handleInstall = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
      setInstallMessage('Instalado na tela inicial.');
    } else if (outcome === 'dismissed') {
      setInstallMessage('Instalação cancelada — você pode instalar quando quiser.');
    }
  };

  return (
    <section className="ru-pwa-card" aria-label="Aplicativo instalável do navegador">
      <div className="ru-pwa-main">
        <div className="ru-pwa-header">
          <div className="ru-pwa-icon" aria-hidden="true">
            <Smartphone size={18} strokeWidth={1.85} />
          </div>
          <div>
            <h2>Instale direto pelo navegador</h2>
            <p className="ru-pwa-desc">
              Aplicativo nativo do navegador (PWA): fica na sua tela inicial sem passar por loja de
              apps, sem cadastro e mantendo o último cardápio salvo para abrir offline no ônibus ou
              no campus.
            </p>
          </div>
        </div>

        <ul className="ru-pwa-pillars">
          <li>
            <Download size={14} strokeWidth={2} aria-hidden="true" />
            <span>Sem loja de apps</span>
          </li>
          <li>
            <ShieldCheck size={14} strokeWidth={2} aria-hidden="true" />
            <span>Sem coleta de dados pessoais</span>
          </li>
          <li>
            <WifiOff size={14} strokeWidth={2} aria-hidden="true" />
            <span>Funciona offline</span>
          </li>
        </ul>
      </div>

      <div className="ru-pwa-action">
        {isInstalled ? (
          <span className="ru-pwa-installed">
            <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" />
            App instalado neste aparelho
          </span>
        ) : canPromptInstall ? (
          <button type="button" className="ru-pwa-button" onClick={handleInstall}>
            <Download size={16} strokeWidth={2} aria-hidden="true" />
            <span>Instalar no celular</span>
          </button>
        ) : isIosSafari ? (
          <p className="ru-pwa-hint">
            No iPhone/Safari: toque em <strong>Compartilhar</strong> e depois em{' '}
            <strong>Adicionar à Tela de Início</strong>.
          </p>
        ) : (
          <p className="ru-pwa-hint">
            Abra o menu do navegador e toque em <strong>Instalar aplicativo</strong> ou{' '}
            <strong>Adicionar à tela inicial</strong>.
          </p>
        )}
        {installMessage && <span className="ru-pwa-feedback">{installMessage}</span>}
      </div>
    </section>
  );
}
