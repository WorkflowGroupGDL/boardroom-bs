(function (global) {
  const MODE_RANK = {
    none: 0,
    read: 1,
    scoped: 2,
    write: 3,
    admin: 4,
  };

  function isGlobalAdmin(user) {
    return Boolean(user && user.es_alcance_global && user.is_staff);
  }

  function getModuleConfig(user, moduleKey) {
    if (!user || !moduleKey || !user.modules) return null;
    return user.modules[moduleKey] || null;
  }

  function canAccessModule(user, moduleKey, minMode = 'read') {
    if (!user || !moduleKey) return false;
    if (isGlobalAdmin(user)) return true;

    const mod = getModuleConfig(user, moduleKey);
    if (!mod || mod.can_access !== true) return false;

    const mode = mod.mode || 'read';
    if (mode === 'none') return false;

    const currentRank = MODE_RANK[mode] ?? 0;
    const requiredRank = MODE_RANK[minMode] ?? 1;
    return currentRank >= requiredRank;
  }

  function enforceModuleRoute(user, moduleKey, redirectTo = '/dashboard.html', minMode = 'read') {
    if (!canAccessModule(user, moduleKey, minMode)) {
      global.location.replace(redirectTo);
      return false;
    }
    return true;
  }

  /**
   * Valida acceso a una pestaña (tab) dentro de un módulo.
   * Fallback: si el módulo no define `tabs`, se permite si el módulo es accesible.
   */
  function canAccessTab(user, moduleKey, tabKey, defaultAllowed = true) {
    if (!canAccessModule(user, moduleKey, 'read')) return false;
    if (isGlobalAdmin(user)) return true;

    const mod = getModuleConfig(user, moduleKey);
    if (!mod) return false;

    if (mod.tabs && Object.prototype.hasOwnProperty.call(mod.tabs, tabKey)) {
      return mod.tabs[tabKey] === true;
    }

    return defaultAllowed;
  }

  /**
   * Valida si el usuario puede ejecutar una acción/botón.
   * Busca en:
   * 1) mod.tab_actions[actionKey] (ej. "personas.crear", "finanzas.abonar")
   * 2) mod.actions[actionKey] (ej. "personas.crear" o "create")
   * 3) fallbackCrud en mod.actions[fallbackCrud] (ej. "view" | "create" | "edit" | "delete" | "publish")
   */
  function canPerformAction(user, moduleKey, actionKey, options = {}) {
    const { tabKey = null, fallbackCrud = null, defaultAllowed = false } = options;

    if (!canAccessModule(user, moduleKey, 'read')) return false;
    if (isGlobalAdmin(user)) return true;

    if (tabKey && !canAccessTab(user, moduleKey, tabKey, true)) {
      return false;
    }

    const mod = getModuleConfig(user, moduleKey);
    if (!mod) return false;

    const tabActions = mod.tab_actions || {};
    const modActions = mod.actions || {};

    if (actionKey) {
      if (Object.prototype.hasOwnProperty.call(tabActions, actionKey)) {
        return tabActions[actionKey] === true;
      }
      if (Object.prototype.hasOwnProperty.call(modActions, actionKey)) {
        return modActions[actionKey] === true;
      }
    }

    if (fallbackCrud && Object.prototype.hasOwnProperty.call(modActions, fallbackCrud)) {
      return modActions[fallbackCrud] === true;
    }

    return defaultAllowed;
  }

  function setElementAccess(el, allowed, behavior = 'hide') {
    if (!el) return;

    if (allowed) {
      el.classList.remove('d-none', 'is-restricted-hidden');
      el.removeAttribute('aria-disabled');
      if ('disabled' in el) {
        el.disabled = false;
      }
      el.classList.remove('disabled', 'opacity-50', 'pe-none');
      return;
    }

    el.setAttribute('aria-disabled', 'true');
    if (behavior === 'disable') {
      if ('disabled' in el) {
        el.disabled = true;
      }
      el.classList.add('disabled', 'opacity-50', 'pe-none');
    } else {
      el.classList.add('d-none', 'is-restricted-hidden');
    }
  }

  /**
   * Aplica permisos a:
   * - Tabs: [data-tab] y paneles #tab-<key> o [data-tab-panel="<key>"]
   * - Acciones/botones: [data-guard-action] con opcional [data-guard-tab] y [data-guard-crud]
   */
  function applyGranularGuards(user, moduleKey, root = document, options = {}) {
    const tabBehavior = options.tabBehavior || 'hide';
    const actionBehavior = options.actionBehavior || 'hide';
    const scope = root && typeof root.querySelectorAll === 'function' ? root : document;

    // 1. Tabs y paneles
    const tabButtons = Array.from(scope.querySelectorAll('[data-tab]'));
    const allowedTabs = [];

    tabButtons.forEach((btn) => {
      const tabKey = btn.getAttribute('data-tab');
      if (!tabKey) return;

      const allowed = canAccessTab(user, moduleKey, tabKey, true);
      setElementAccess(btn, allowed, tabBehavior);

      const panel =
        scope.querySelector(`[data-tab-panel="${tabKey}"]`) ||
        document.getElementById(`tab-${tabKey}`);

      if (panel) {
        if (!allowed) {
          panel.classList.remove('active', 'show');
          panel.classList.add('d-none');
        } else {
          panel.classList.remove('d-none');
        }
      }

      if (allowed) {
        allowedTabs.push({ key: tabKey, btn, panel });
      }
    });

    // Si el tab activo quedó bloqueado, activar el primer tab permitido
    if (tabButtons.length > 0 && allowedTabs.length > 0) {
      const activeBtn = tabButtons.find(
        (btn) => btn.classList.contains('active') && !btn.classList.contains('d-none')
      );
      if (!activeBtn) {
        const first = allowedTabs[0];
        tabButtons.forEach((b) => b.classList.remove('active'));
        first.btn.classList.add('active');
        if (first.panel) {
          first.panel.classList.add('active', 'show');
        }
      }
    }

    // 2. Botones, forms y controles con data-guard-action
    const guardedEls = Array.from(scope.querySelectorAll('[data-guard-action]'));
    guardedEls.forEach((el) => {
      const actionKey = el.getAttribute('data-guard-action');
      const tabKey = el.getAttribute('data-guard-tab') || null;
      const fallbackCrud = el.getAttribute('data-guard-crud') || null;
      const mode = el.getAttribute('data-guard-mode') || actionBehavior;

      const allowed = canPerformAction(user, moduleKey, actionKey, {
        tabKey,
        fallbackCrud,
        defaultAllowed: false,
      });

      setElementAccess(el, allowed, mode);
    });
  }

  global.BoardroomModuleGuard = {
    canAccessModule,
    enforceModuleRoute,
    canAccessTab,
    canPerformAction,
    applyGranularGuards,
  };
})(window);
