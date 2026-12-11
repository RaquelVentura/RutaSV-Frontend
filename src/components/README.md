# Componentes

Cada carpeta agrupa piezas por lo que hacen. Antes de escribir un componente nuevo, revisa si ya existe aquí:
si dos vistas usan lo mismo, va en la carpeta que le corresponde y las vistas lo importan.

| Carpeta | Qué contiene |
|---|---|
| `ui/` | Piezas genéricas: `Button`, `LinkButton`, `Container`, `Dialog`, `Pill`, `Avatar`, `FilterSelect`, `SearchInput`, `Pagination`, `PriceRange`, `EmptyState`, `PageMessage`, `DetailItem`, `SectionHeading`, `Icon`, `FilterIcon`, `StarIcon`, `PageHeader` (encabezado de las páginas de admin y operador) |
| `forms/` | Campos de formulario: `Input`, `Select`, `Textarea` (un solo estilo, con `size`), `FormField`, `SelectField`, `Field` (etiqueta corta + control de los paneles) |
| `feedback/` | Avisos: `FloatingNotice` (flotante, se quita solo; todos comparten una pila arriba a la derecha) y `LoadingIndicator` (mientras llega el contenido) |
| `layout/` | Estructura de página: `NavBar`, `Footer`, `UserMenu`, `BrandLink` (logo), `BottomNav` (navegación inferior en móvil), `PanelShell` y `StaffShell` (menú lateral de admin y operador), `PanelSearch` (buscador con sugerencias), `MenuButton` (hamburguesa) |
| `routing/` | `ProtectedRoute` (con sesión y rol), `GuestRoute` (solo sin sesión), `ScrollToTop` (cada vista abre desde arriba) |
| `cards/` | Tarjetas: `ExperienceCard`, `CategoryCard`, `DestinationCard`, `TestimonialCard` |
| `admin/` | Piezas propias del panel del administrador: `AdminCard` |
| `operator/` | Panel del operador: `Charts`, `CuposCalendar`, `RequestDocumentCard` |
| `experience/` | Ficha de experiencia: `PhotoGallery`, `SlotCalendar`, `MobileFilters` (filtros del explorador en teléfono) |
| `tourist/` | `MiActividadShell` (cabecera y pestañas de Mi actividad) |
| `auth/` | Acceso: `AnimatedLogo`, `AuthCarousel`, `GoogleSignIn` |
| `home/` | Secciones del inicio |
| `map/` | `LeafletMap` |

Las vistas viven en `src/pages/`, los layouts de ruta en `src/layouts/` y la lógica compartida en `src/lib/`.
