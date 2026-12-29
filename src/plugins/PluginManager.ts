/**
 * Motor del Sistema de Plugins Extensible - Academia Giantucchi
 *
 * Permite registrar, activar, desactivar y ejecutar ganchos (hooks)
 * para extender la plataforma con certificados, evaluaciones, webhooks y analíticas.
 */

import { AcademiaPlugin, User, Course, VideoDriveLink, Module } from '../types';
import { googleDrivePlugin } from './googleDrivePlugin';
import { quizzesPlugin, quizzesPluginEngine } from './QuizzesPlugin';
import { liveMeetingsPlugin } from './LiveMeetingsPlugin';
import { syncSeasonalPluginState, type SeasonalMode } from '../lib/seasonalTheme';

export const DEFAULT_PLUGINS: AcademiaPlugin[] = [
  googleDrivePlugin,
  {
    id: 'pdf-certificates',
    name: 'Plugin de Certificados PDF Institucionales',
    description: 'Genera y emite un certificado oficial firmado al completar el 100% de un programa o curso de mentoría.',
    version: '1.2.0',
    enabled: true,
    category: 'certificates',
    icon: 'Award',
    config: {
      institutionName: 'Academia Giantucchi',
      signatoryTitle: 'Prof. Giancarlo Giantucchi - Mentor Director & Evaluador',
      primaryColor: '#06b6d4',
      badgeText: 'Certificado de Excelencia Técnica',
      backgroundColor: 'dark',
      signatureImage: '',
      enableUniversitySignature: false,
      universitySignatoryTitle: 'Dirección Académica - Universidad / Instituto',
      universitySignatureImage: '',
      institutionLogo: '/logo.avif',
    },
  },
  quizzesPlugin,
  liveMeetingsPlugin,
  {
    id: 'discord-slack-bridge',
    name: 'Plugin de Integración Discord / Slack Webhook',
    description: 'Notifica en canales de la comunidad en tiempo real cuando un alumno realiza preguntas de mentoría o completa módulos.',
    version: '1.0.4',
    enabled: true,
    category: 'integrations',
    icon: 'MessageSquare',
    config: {
      webhookUrl: 'https://discord.com/api/webhooks/demo-giantucchi-academy',
      notifyOnQnA: true,
      notifyOnCompletion: true,
    },
  },
  {
    id: 'learning-analytics',
    name: 'Plugin de Analítica de Rendimiento de Mentees',
    description: 'Visualiza mapas de calor de estudio, duraciones medias por video y tasa de retención estudiantil.',
    version: '1.1.0',
    enabled: true,
    category: 'analytics',
    icon: 'BarChart3',
    config: {
      enableHeatmaps: true,
      trackSessionDuration: true,
    },
  },
  {
    id: 'youtube-ai-builder',
    name: 'Plugin AI YouTube Course Builder',
    description: 'Generador y estructurador automático de cursos temáticos a partir de playlists y búsquedas de YouTube usando Gemini IA.',
    version: '1.0.0',
    enabled: true,
    category: 'integrations',
    icon: 'Youtube',
    config: {
      enableAiStructuring: true,
      defaultLanguage: 'es',
      allowMentorAccess: true,
    },
  },
  {
    id: 'docentos-customizer',
    name: 'Plugin de Personalización y Versiones de DocentOS',
    description: 'Permite alternar entre la versión DocentOS Moderna v0.5 (Unificada y Simétrica) y DocentOS Clásica v0.4 (Desplegada en 11 pestañas como en la versión anterior), además de personalizar temas de color y densidad.',
    version: '1.0.0',
    enabled: true,
    category: 'custom',
    icon: 'Palette',
    config: {
      interfaceVersion: 'v0.5-modern',
      colorTheme: 'cyan',
      colorMode: 'dark',
      density: 'comfortable',
      showQuickVersionSwitcher: false,
      customCampusName: '',
      customBrandName: '',
      customLogoUrl: '',
    },
  },
  {
    id: 'seasonal-festivities',
    name: 'Plugin de Festividades y Ambientación Estacional',
    description: 'Activa, desactiva o fuerza las festividades de DocentOS (Halloween, Navidad y Verano) como complemento y respaldo de la automatización automática por calendario.',
    version: '1.0.0',
    enabled: true,
    category: 'custom',
    icon: 'Sparkles',
    config: {
      mode: 'auto',
      showBanner: true,
      showParticles: true,
      showFestiveHats: true,
    },
  },
];

export interface AnalyticsEvent {
  timestamp: string;
  eventType: 'lesson_complete' | 'course_complete' | 'comment_submit' | 'quiz_pass';
  userId: string;
  userName: string;
  meta: Record<string, any>;
}

class PluginManagerEngine {
  private plugins: AcademiaPlugin[] = [...DEFAULT_PLUGINS];
  private analyticsLog: AnalyticsEvent[] = [];

  public getPlugins(): AcademiaPlugin[] {
    return this.plugins;
  }

  public registerPlugin(plugin: AcademiaPlugin): void {
    const exists = this.plugins.some((p) => p.id === plugin.id);
    if (!exists) {
      this.plugins.push(plugin);
    }
  }

  public getPlugin(id: string): AcademiaPlugin | undefined {
    return this.plugins.find((p) => p.id === id);
  }

  public isEnabled(id: string): boolean {
    const p = this.getPlugin(id);
    return p ? p.enabled : false;
  }

  public togglePlugin(id: string, enabled?: boolean): AcademiaPlugin[] {
    this.plugins = this.plugins.map((p) => {
      if (p.id === id) {
        return { ...p, enabled: enabled !== undefined ? enabled : !p.enabled };
      }
      return p;
    });
    if (id === 'seasonal-festivities') {
      this.syncSeasonalState();
    }
    return this.plugins;
  }

  public updateConfig(id: string, newConfig: Record<string, any>): AcademiaPlugin[] {
    this.plugins = this.plugins.map((p) => {
      if (p.id === id) {
        return { ...p, config: { ...p.config, ...newConfig } };
      }
      return p;
    });
    if (typeof window !== 'undefined' && id === 'docentos-customizer') {
      window.dispatchEvent(new CustomEvent('docentos-customizer-change', { detail: newConfig }));
    }
    if (id === 'seasonal-festivities') {
      this.syncSeasonalState();
    }
    return this.plugins;
  }

  public setPlugins(pluginsList: AcademiaPlugin[]): void {
    if (Array.isArray(pluginsList) && pluginsList.length > 0) {
      this.plugins = pluginsList;
      if (typeof window !== 'undefined') {
        const customizer = pluginsList.find((p) => p.id === 'docentos-customizer');
        if (customizer?.config) {
          const cfg = { ...customizer.config };
          if (cfg.customCampusName === 'Academia Giantucchi') cfg.customCampusName = 'DocentOS Command Center';
          if (cfg.customBrandName === 'Academia Giantucchi') cfg.customBrandName = 'DocentOS';
          if (cfg.customBrandName && typeof cfg.customBrandName === 'string') {
            try {
              localStorage.setItem('docentos_custom_brand_name', cfg.customBrandName.trim());
            } catch {}
          }
          if (cfg.customLogoUrl && typeof cfg.customLogoUrl === 'string') {
            try {
              localStorage.setItem('docentos_custom_logo_url', cfg.customLogoUrl.trim());
            } catch {}
          }
          if (cfg.customCampusName && typeof cfg.customCampusName === 'string') {
            try {
              localStorage.setItem('docentos_custom_campus_name', cfg.customCampusName.trim());
            } catch {}
          }
          window.dispatchEvent(new CustomEvent('docentos-customizer-change', { detail: cfg }));
        }
      }
      this.syncSeasonalState();
    }
  }

  private syncSeasonalState(): void {
    const seasonal = this.getPlugin('seasonal-festivities');
    if (!seasonal) return;
    const cfg = seasonal.config || {};
    syncSeasonalPluginState({
      enabled: seasonal.enabled,
      mode: cfg.mode as SeasonalMode,
      showBanner: cfg.showBanner !== false,
      showParticles: cfg.showParticles !== false,
      showFestiveHats: cfg.showFestiveHats !== false,
    });
  }

  // ==================== LIFECYCLE HOOKS ====================

  /**
   * Hook 1: Se dispara cuando el estudiante marca una lección como completada
   */
  public async onLessonComplete(user: User, video: VideoDriveLink): Promise<void> {
    if (this.isEnabled('learning-analytics')) {
      this.recordAnalyticsEvent('lesson_complete', user, { videoId: video.id, title: video.title });
    }

    if (this.isEnabled('discord-slack-bridge')) {
      const bridgeConfig = this.getPlugin('discord-slack-bridge')?.config || {};
      if (bridgeConfig.notifyOnCompletion && bridgeConfig.webhookUrl) {
        this.sendWebhookNotification(bridgeConfig.webhookUrl, {
          content: `🎓 **DocentOS Integration**\n**Alumno:** ${user.name}\n**Acción:** Lección Completada — *"${video.title}"*`,
        });
      }
    }
  }

  /**
   * Hook 2: Se dispara cuando el estudiante alcanza el 100% de progreso del curso
   */
  public async onCourseComplete(user: User, course: Course): Promise<void> {
    if (this.isEnabled('learning-analytics')) {
      this.recordAnalyticsEvent('course_complete', user, { courseId: course.id, title: course.title });
    }

    if (this.isEnabled('discord-slack-bridge')) {
      const bridgeConfig = this.getPlugin('discord-slack-bridge')?.config || {};
      if (bridgeConfig.notifyOnCompletion && bridgeConfig.webhookUrl) {
        this.sendWebhookNotification(bridgeConfig.webhookUrl, {
          content: `🏆 **¡Curso Graduado en DocentOS!**\n**Alumno:** ${user.name}\n**Curso:** *"${course.title}"*\n¡El certificado oficial ha sido emitido con éxito!`,
        });
      }
    }
  }

  /**
   * Hook 3: Se dispara cuando un usuario publica una pregunta en la zona de mentoría
   */
  public async onCommentSubmit(user: User, commentData: { videoTitle: string; content: string }): Promise<void> {
    if (this.isEnabled('learning-analytics')) {
      this.recordAnalyticsEvent('comment_submit', user, commentData);
    }

    if (this.isEnabled('discord-slack-bridge')) {
      const bridgeConfig = this.getPlugin('discord-slack-bridge')?.config || {};
      if (bridgeConfig.notifyOnQnA && bridgeConfig.webhookUrl) {
        this.sendWebhookNotification(bridgeConfig.webhookUrl, {
          content: `💬 **Nueva Consulta de Mentoría**\n**Usuario:** ${user.name}\n**Lección:** ${commentData.videoTitle}\n**Pregunta:** "${commentData.content}"`,
        });
      }
    }
  }

  /**
   * Hook 4: Se dispara al renderizar el visor del curso
   */
  public onRenderCourseViewer(course: Course): { hasQuizzes: boolean; hasCertificates: boolean } {
    return {
      hasQuizzes: this.isEnabled('interactive-quizzes'),
      hasCertificates: this.isEnabled('pdf-certificates'),
    };
  }

  public get quizzesEngine() {
    return quizzesPluginEngine;
  }

  /**
   * Hook 5: Se dispara cuando un estudiante aprueba un examen
   */
  public async onQuizPass(user: User, moduleId: string, scorePercentage: number): Promise<void> {
    if (this.isEnabled('learning-analytics')) {
      this.recordAnalyticsEvent('quiz_pass', user, { moduleId, scorePercentage });
    }

    if (this.isEnabled('discord-slack-bridge')) {
      const bridgeConfig = this.getPlugin('discord-slack-bridge')?.config || {};
      if (bridgeConfig.notifyOnCompletion && bridgeConfig.webhookUrl) {
        this.sendWebhookNotification(bridgeConfig.webhookUrl, {
          content: `📝 **Examen Aprobado**\n**Alumno:** ${user.name}\n**Módulo ID:** ${moduleId}\n**Nota Obtendida:** ${scorePercentage}%`,
        });
      }
    }
  }

  /**
   * Obtiene el umbral de aprobación vigente según la configuración del plugin
   */
  public getQuizPassingScore(): number {
    const plugin = this.getPlugin('interactive-quizzes');
    return plugin?.config?.passingScore || 80;
  }

  /**
   * Obtiene el número máximo de intentos vigente según la configuración del plugin
   */
  public getQuizMaxAttempts(): number {
    const plugin = this.getPlugin('interactive-quizzes');
    return plugin?.config?.maxAttempts || 3;
  }

  /**
   * Verifica si un módulo está desbloqueado para el usuario según la configuración del plugin
   */
  public isModuleUnlocked(modules: Module[], moduleIndex: number, userId: string): boolean {
    const plugin = this.getPlugin('interactive-quizzes');
    const enabled = plugin ? plugin.enabled : false;
    const enforceLocking = plugin?.config?.enforceModuleLocking !== false;
    const passingThreshold = this.getQuizPassingScore();

    if (!enforceLocking) return true;
    return quizzesPluginEngine.isModuleUnlocked(modules, moduleIndex, userId, passingThreshold, enabled);
  }

  /**
   * Helper privado para enviar Petición HTTP Real a Webhooks de Slack / Discord
   */
  private async sendWebhookNotification(webhookUrl: string, payload: { content: string }): Promise<void> {
    if (!webhookUrl || !webhookUrl.startsWith('http')) return;
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.warn('[DocentOS Webhook Note]: Webhook dispatch attempted:', err);
    }
  }

  /**
   * Helper de registro de analíticas
   */
  private recordAnalyticsEvent(
    eventType: AnalyticsEvent['eventType'],
    user: User,
    meta: Record<string, any>
  ): void {
    const evt: AnalyticsEvent = {
      timestamp: new Date().toISOString(),
      eventType,
      userId: user.id,
      userName: user.name,
      meta,
    };
    this.analyticsLog.unshift(evt);
  }

  public getAnalyticsEvents(): AnalyticsEvent[] {
    return this.analyticsLog;
  }

  /**
   * Obtiene la versión activa de interfaz de DocentOS ('v0.5-modern' o 'v0.4-classic').
   * Si el plugin está desactivado, siempre devuelve el estándar oficial 'v0.5-modern'.
   */
  public getInterfaceVersion(): 'v0.5-modern' | 'v0.4-classic' {
    if (!this.isEnabled('docentos-customizer')) return 'v0.5-modern';
    const plugin = this.getPlugin('docentos-customizer');
    const version = plugin?.config?.interfaceVersion;
    return version === 'v0.4-classic' ? 'v0.4-classic' : 'v0.5-modern';
  }

  /**
   * Obtiene la configuración completa del personalizador de DocentOS.
   */
  public getCustomizerConfig(): {
    interfaceVersion: 'v0.5-modern' | 'v0.4-classic';
    colorTheme: 'cyan' | 'violet' | 'emerald' | 'amber';
    colorMode: 'light' | 'dark';
    density: 'comfortable' | 'compact';
    showQuickVersionSwitcher: boolean;
    customCampusName: string;
    customBrandName?: string;
    customLogoUrl?: string;
  } {
    const plugin = this.getPlugin('docentos-customizer');
    const brand = plugin?.config?.customBrandName || (plugin?.config?.customCampusName && plugin?.config?.customCampusName !== 'DocentOS Command Center' ? plugin?.config?.customCampusName : undefined) || 'DocentOS';
    const campus = plugin?.config?.customCampusName || 'DocentOS Command Center';
    return {
      interfaceVersion: plugin?.config?.interfaceVersion === 'v0.4-classic' ? 'v0.4-classic' : 'v0.5-modern',
      colorTheme: plugin?.config?.colorTheme || 'cyan',
      colorMode: plugin?.config?.colorMode === 'light' ? 'light' : 'dark',
      density: plugin?.config?.density || 'comfortable',
      showQuickVersionSwitcher: false,
      customCampusName: campus,
      customBrandName: brand,
      customLogoUrl: plugin?.config?.customLogoUrl || '',
    };
  }
}

export const pluginManager = new PluginManagerEngine();
