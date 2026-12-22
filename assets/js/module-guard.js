(function (global) {
    const MODE_RANK = {
      none: 0,
      read: 1,
      scoped: 2,
      write: 3,
      admin: 4,
    };
  
    function canAccessModule(user, moduleKey, minMode = 'read') {
      if (!user || !moduleKey) return false;
  
      // Alcance global de matriz (staff) tiene pase completo
      if (user.es_alcance_global && user.is_staff) return true;
  
      const mod = user.modules && user.modules[moduleKey];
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
  
    global.BoardroomModuleGuard = {
      canAccessModule,
      enforceModuleRoute,
    };
  })(window);
  