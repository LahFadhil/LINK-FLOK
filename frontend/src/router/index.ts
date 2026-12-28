import type { RouteRecordRaw } from 'vue-router'

// Halaman admin dimuat terpisah (lazy) agar bundle publik tetap kecil.
export const routes: RouteRecordRaw[] = [
  { path: '/', component: () => import('@/views/public/PortalView.vue') },
  { path: '/admin/login', component: () => import('@/views/admin/AdminLogin.vue') },
  {
    path: '/admin',
    component: () => import('@/layouts/AdminLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', component: () => import('@/views/admin/LinksView.vue'), meta: { title: 'Tautan' } },
      { path: 'statistik', component: () => import('@/views/admin/StatsView.vue'), meta: { title: 'Statistik' } },
      { path: 'profil', component: () => import('@/views/admin/ProfileView.vue'), meta: { title: 'Profil', superAdmin: true } },
      { path: 'tampilan', component: () => import('@/views/admin/AppearanceView.vue'), meta: { title: 'Tampilan', superAdmin: true } },
      { path: 'pengguna', component: () => import('@/views/admin/UsersView.vue'), meta: { title: 'Pengguna', superAdmin: true } },
      { path: 'akun', component: () => import('@/views/admin/AccountView.vue'), meta: { title: 'Akun saya' } }
    ]
  },
  { path: '/:pathMatch(.*)*', component: () => import('@/views/public/NotFoundView.vue') }
]
