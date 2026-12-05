(function () {
  'use strict';
  var root = document.documentElement;
  var siteId = root.getAttribute('data-bui-site-id');
  if (siteId !== 'founder-portfolio') return;
  var key = 'bui-color-theme:v1:' + siteId;
  var legacyKey = 'bui-color-theme:v1:' + window.location.hostname;
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var labels;
  var choice;

  function labelSet() {
    var lang = root.lang || '';
    if (lang.indexOf('fr') === 0) return { group: 'Thème du site', light: 'Clair', dark: 'Sombre', system: 'Système' };
    if (lang.indexOf('vi') === 0) return { group: 'Giao diện trang web', light: 'Sáng', dark: 'Tối', system: 'Hệ thống' };
    return { group: 'Website theme', light: 'Light', dark: 'Dark', system: 'System' };
  }

  function valid(value) {
    return value === 'light' || value === 'dark' || value === 'system';
  }

  function readChoice() {
    var value = null;
    try {
      value = window.localStorage.getItem(key);
      if (!valid(value) && legacyKey !== key) {
        value = window.localStorage.getItem(legacyKey);
        if (value === 'light' || value === 'dark') window.localStorage.setItem(key, value);
      }
    } catch (ignore) {
      value = null;
    }
    return valid(value) ? value : 'light';
  }

  function resolve(value) {
    if (value === 'system') return media && media.matches ? 'dark' : 'light';
    return value;
  }

  function apply(value) {
    var resolved = resolve(value);
    choice = value;
    root.setAttribute('data-theme', resolved);
    root.style.colorScheme=resolved;
    root.setAttribute('data-bui-theme', resolved);
    root.setAttribute('data-bui-theme-choice', value);
    root.classList.toggle('bui-night', resolved === 'dark');
    syncButtons();
  }

  function syncButtons() {
    var buttons = document.querySelectorAll('[data-theme-toggle][data-theme-mode]');
    for (var i = 0; i < buttons.length; i += 1) {
      var button = buttons[i];
      var mode = button.getAttribute('data-theme-mode');
      button.setAttribute('data-bui-theme-value',mode);
      var text = mode === 'light' ? labels.light : mode === 'dark' ? labels.dark : labels.system;
      button.textContent = text;
      button.setAttribute('aria-label', labels.group + ': ' + text);
      button.setAttribute('aria-pressed', mode === choice ? 'true' : 'false');
      button.removeAttribute('hidden');
    }
  }

  /* BUI NAVIGATION APPEARANCE: reuse the existing controller and buttons. */
  function placeAppearanceInNavigation(control) {
    if (!control || control.hasAttribute('data-bui-nav-appearance')) return;
    control.setAttribute('data-bui-nav-appearance', '');
    var header = document.querySelector('header.site-header,header.header,header.v3-header,header.cv-top,header nav.wrap');
    var desktop, mobile, trigger, panel, lang = (root.lang || 'en').slice(0,2);
    var words = {en:['Menu','Open navigation','Close navigation'],fr:['Menu','Ouvrir le menu','Fermer le menu'],vi:['Menu','Mở menu','Đóng menu']}[lang] || ['Menu','Open navigation','Close navigation'];
    function at(selector) { return header && header.querySelector(selector); }
    function insertAfter(parent, anchor) {
      if (control.parentNode !== parent || (anchor && anchor.nextElementSibling !== control)) {
        parent.insertBefore(control, anchor ? anchor.nextSibling : null);
      }
    }
    if (header && header.matches('.site-header')) {
      desktop = mobile = at('.main-nav');
      trigger = at('.mobile-toggle');
    } else if (header && header.matches('.header')) {
      desktop = at('.actions'); mobile = at('#main-nav'); trigger = at('#menu-toggle');
    } else if (header && header.matches('.v3-header')) {
      desktop = at('.v3-header-actions'); mobile = at('.v3-menu-panel'); trigger = at('.v3-menu');
    } else if (header && (header.matches('.cv-top') || header.matches('nav.wrap'))) {
      // These legacy header layouts have no existing mobile disclosure.
      panel = document.createElement('div'); panel.className = 'bui-appearance-nav-panel'; panel.id = 'bui-appearance-nav-panel';
      var children = header.matches('.cv-top') ? [at('.cv-nav'),at('.cv-langs'),control] : [at('.links')];
      var first = children[0];
      if (!first) throw new Error('BUI navigation panel target missing');
      header.insertBefore(panel,first);
      children.forEach(function(el){if(el) panel.appendChild(el);});
      trigger = document.createElement('button'); trigger.type='button'; trigger.className='bui-appearance-menu';
      trigger.setAttribute('aria-controls',panel.id); trigger.setAttribute('aria-expanded','false');
      trigger.setAttribute('aria-label',words[1]); trigger.textContent='☰ ' + words[0];
      header.insertBefore(trigger,panel);
      header.setAttribute('data-bui-appearance-disclosure','');
      function expanded(open) { trigger.setAttribute('aria-expanded', String(open)); trigger.setAttribute('aria-label',words[open?2:1]); panel.classList.toggle('is-open',open); }
      trigger.addEventListener('click',function(){expanded(trigger.getAttribute('aria-expanded')!=='true');});
      header.addEventListener('keydown',function(event){if(event.key==='Escape'&&trigger.getAttribute('aria-expanded')==='true'){expanded(false);trigger.focus();}});
      desktop=mobile=header.matches('.cv-top') ? panel : at('.links');
      window.addEventListener('resize',function(){if(window.innerWidth>980)expanded(false);});
    }
    if (!desktop || !mobile) {
      // Standalone error page: inline navigation, never body-fixed.
      var main = document.querySelector('main');
      if (!main) throw new Error('BUI appearance placement target missing');
      desktop = mobile = document.createElement('nav');
      desktop.className='bui-appearance-return-nav'; desktop.setAttribute('aria-label',control.getAttribute('aria-label')||words[0]);
      main.appendChild(desktop);
    }
    function relocate() {
      var compact = trigger && getComputedStyle(trigger).display !== 'none';
      var target = compact ? mobile : desktop;
      var anchor = target.querySelector('.lang-switch,.language,.v3-languages,.v3-menu-langs,.cv-langs,.languages');
      insertAfter(target,anchor);
      if (header && header.matches('.site-header')) {
        var height = Math.ceil(header.getBoundingClientRect().height);
        if (height > 0) root.style.setProperty('--bui-nav-actual-height', height + 'px');
      }
    }
    relocate();
    window.addEventListener('resize',relocate,{passive:true});
    if (window.ResizeObserver && header) new ResizeObserver(relocate).observe(header);
  }

  function ensureButtons() {
    var group = document.querySelector('.theme-toggle-group');
    if (!group) {
      var original = document.querySelector('[data-theme-toggle]');
      if (!original) return;
      group = document.createElement('div');
      group.className = 'theme-toggle-group';
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', labels.group);
      original.parentNode.insertBefore(group, original);
      original.parentNode.removeChild(original);
      var values = ['light', 'dark', 'system'];
      for (var i = 0; i < values.length; i += 1) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'theme-toggle';
        button.setAttribute('data-theme-toggle', '');
        button.setAttribute('data-theme-mode', values[i]);
        button.setAttribute('aria-pressed', 'false');
        group.appendChild(button);
      }
    }
    placeAppearanceInNavigation(group);
    group.addEventListener('click', function (event) {
      var target = event.target;
      while (target && target !== group && !target.hasAttribute('data-theme-mode')) {
        target = target.parentNode;
      }
      if (target && target !== group) {
        var value = target.getAttribute('data-theme-mode');
        if (valid(value)) {
          try {
            window.localStorage.setItem(key, value);
          } catch (ignore) {
            root.setAttribute('data-bui-theme-save-error', 'true');
          }
          apply(value);
        }
      }
    });
  }

  labels = labelSet();
  apply(readChoice());
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      ensureButtons();
      syncButtons();
    });
  } else {
    ensureButtons();
    syncButtons();
  }
  if (media) {
    var onSystemChange = function () {
      if (choice === 'system') apply('system');
    };
    if (media.addEventListener) media.addEventListener('change', onSystemChange);
    else if (media.addListener) media.addListener(onSystemChange);
  }
  window.addEventListener('storage', function (event) {
    if (event.key === key) apply(readChoice());
  });
})();
