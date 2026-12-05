// Theme: system by default, toggle persists in localStorage ("ck-theme"). Include in <head> to avoid a flash.
(function(){var k='ck-theme',s=localStorage.getItem(k),d=s?s==='dark':matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.dataset.theme=d?'dark':'light';
window.toggleTheme=function(){var n=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=n;localStorage.setItem(k,n)};})();
