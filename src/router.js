import { createRouter, createWebHistory } from "vue-router";
import { state, waitForSession } from "./lib/store";
const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: (_to, _from, saved) => saved || { top: 0 },
  routes: [
    {
      path: "/entrar",
      component: () => import("./views/AuthView.vue"),
      meta: { public: true },
    },
    {path:'/recuperar-senha',component:()=>import('./views/ForgotPasswordView.vue'),meta:{public:true,authStandalone:true}},
    {path:'/redefinir-senha',component:()=>import('./views/ResetPasswordView.vue'),meta:{public:true,authStandalone:true}},
    { path: "/", component: () => import("./views/PreparedView.vue") },
    { path: "/ficha/editar", component: () => import("./views/SheetEditView.vue") },
    { path: "/ficha", component: () => import("./views/SheetView.vue") },
    { path: "/talentos", component: () => import("./views/FeatsView.vue") },
    { path: "/preparar", component: () => import("./views/CatalogView.vue") },
    { path: "/classes/:id/magias", component: () => import("./views/ClassSpellsView.vue") },
    {
      path: "/personagens",
      component: () => import("./views/CharactersView.vue"),
    },
    {
      path: "/magias/nova",
      component: () => import("./views/SpellFormView.vue"),
    },
    {
      path: "/magias/:id/editar",
      component: () => import("./views/SpellFormView.vue"),
    },
    {
      path: "/compendios",
      component: () => import("./views/CompendiumsView.vue"),
    },
    { path: "/:pathMatch(.*)*", redirect: "/" },
  ],
});
router.beforeEach(async (to) => {
  if(to.meta.authStandalone)return true;
  await waitForSession();
  if (!to.meta.public && !state.user) return "/entrar";
  if (to.path === "/entrar" && state.user) return "/";
});
window.addEventListener("grimorio:unauthorized", () =>
  router.replace("/entrar"),
);
export default router;
