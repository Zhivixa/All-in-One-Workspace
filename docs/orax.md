# ORAX — All-in-One Workspace AI Assistant

![ORAX philosophy](assets/orax-philosophy.svg)

**Orchestrate. Remember. Act. Extend.**

ORAX was chosen as a concise, four-letter name for a globally usable, voice-friendly assistant. It retains the simplicity of ORA and adds X to express extensibility. The expansion is our product philosophy, not a historical etymology or a claim of trademark exclusivity. ORAX is a working product identity; public commercial trademark clearance remains pending.

| Letter | Principle | Responsibility |
| --- | --- | --- |
| O | Orchestrate | Coordinate projects, work items, tools and people within approved scope. |
| R | Remember | Recover authorized project knowledge, decisions, evidence and checkpoints. |
| A | Act | Plan and execute permitted work, validate outcomes and report blockers. |
| X | eXtend | Extend domain skills and supported tools without coupling to a model or agent runtime. |

**Every project remembers.** ORAX supports business, software, hardware, research, manufacturing and other project types through a shared continuity contract. GitHub remains the authoritative work and artifact store. Context is initialized only when explicitly authorized, isolated by registered project identity and verified against current evidence before resumption. No custom MCP, extra credentials, agent runtime or database is required. Existing approved GitHub access and tool availability determine actual execution.

The user-facing plugin is ORAX; stable internal identity is master-company-assistant. Existing installations need the approved package-update route for the display-name change. The original [company workspace overview](assets/company-overview.svg) places ORAX between the four user roles and the existing company management and GitHub layers. The separate philosophy graphic is supplementary, not a replacement for that overview. See [modular Assistant](modular-assistant.md) and [repository-driven distribution](repository-driven-assistant.md). This source candidate does not imply deployed or live-certified behavior.

## Prompt library — English, فارسی, Español

Use ORAX in ChatGPT after the organization-approved plugin is installed and activated and your own GitHub connection is authorized. Select ORAX explicitly (for example, via the plugin picker or `@ORAX` where supported), then type or dictate any of the prompts below. You can speak naturally; the examples are not required commands. Replace fictional project names, issue numbers and requirements with your own authorized references. For a new conversation, ORAX may need to verify your organization and project identity again.

**How to use these examples safely:** Read-only requests are intended to inspect authorized records. For writes, approvals, structural provisioning, checkpoint persistence, release or execution, ORAX must verify the actual tools, current permissions, enabled modules and applicable approval route. If a tool or access is missing, it should provide a draft, plan or blocker instead of claiming success. Optional domains must be enabled; no prompt grants access, starts an external runner or guarantees live execution. Voice dictation alone does not guarantee plugin activation. These are illustrative prompts, not a claim that every scenario has passed live acceptance.

<p lang="fa" dir="rtl" align="right"><strong>فارسی:</strong> پس از انتخاب اوراکس در <span dir="ltr">ChatGPT</span> و اتصال مجاز <span dir="ltr">GitHub</span>، نمونه‌ها را به زبان دلخواه تایپ یا به‌صورت صوتی بیان کنید. نام‌ها و شماره‌های فرضی را با موارد مجاز خود جایگزین کنید. برای تغییرات، ذخیره چک‌پوینت و عملیات حساس، تأیید و دسترسی واقعی لازم است.</p>

**Español:** Después de seleccionar ORAX en ChatGPT y autorizar tu conexión de GitHub, escribe o dicta los ejemplos en el idioma que prefieras. Sustituye los nombres y números ficticios por referencias autorizadas. Las modificaciones, los puntos de control y las operaciones sensibles requieren permisos y las aprobaciones aplicables.

85 examples in three languages, grouped by activity. Each row expresses the same request in English, Persian and Spanish.

### Getting started and everyday use

| English prompt | <span lang="fa" dir="rtl">پرامپت فارسی</span> | Prompt en español |
| :--- | ---: | :--- |
| ORAX, explain how All-in-One Workspace works for my role. | <span lang="fa" dir="rtl">اوراکس، توضیح بده <span dir="ltr">All-in-One Workspace</span> برای نقش من چگونه کار می‌کند.</span> | ORAX, explícame cómo funciona All-in-One Workspace para mi rol. |
| Show the organizations, products and projects I am authorized to access. | <span lang="fa" dir="rtl">سازمان‌ها، محصولات و پروژه‌هایی را که مجاز به دسترسی به آن‌ها هستم نشان بده.</span> | Muéstrame las organizaciones, los productos y los proyectos a los que tengo acceso autorizado. |
| Open my project Nova and summarize its current state without changing anything. | <span lang="fa" dir="rtl">پروژه <span dir="ltr">Nova</span> من را باز کن و بدون ایجاد تغییر، وضعیت فعلی آن را خلاصه کن.</span> | Abre mi proyecto Nova y resume su estado actual sin cambiar nada. |
| What should I work on today based on my assigned tasks, priorities and deadlines? | <span lang="fa" dir="rtl">با توجه به کارهای واگذارشده، اولویت‌ها و مهلت‌ها، امروز بهتر است روی چه کارهایی تمرکز کنم؟</span> | ¿En qué debería trabajar hoy según mis tareas asignadas, prioridades y plazos? |
| Teach me how to create and track a task, one step at a time. | <span lang="fa" dir="rtl">مرحله‌به‌مرحله به من یاد بده چگونه یک کار ایجاد و پیگیری کنم.</span> | Enséñame paso a paso cómo crear una tarea y hacer su seguimiento. |
| Show which ORAX capabilities are enabled for my organization and which actions require approval. | <span lang="fa" dir="rtl">نشان بده کدام قابلیت‌های اوراکس برای سازمان من فعال‌اند و چه اقداماتی نیاز به تأیید دارند.</span> | Muéstrame qué capacidades de ORAX están habilitadas para mi organización y qué acciones requieren aprobación. |

### Project planning, context and continuity

| English prompt | <span lang="fa" dir="rtl">پرامپت فارسی</span> | Prompt en español |
| :--- | ---: | :--- |
| Help me define a new research project with objectives, scope, milestones and acceptance criteria. | <span lang="fa" dir="rtl">کمکم کن یک پروژه تحقیقاتی جدید با اهداف، محدوده، نقاط عطف و معیارهای پذیرش تعریف کنیم.</span> | Ayúdame a definir un nuevo proyecto de investigación con objetivos, alcance, hitos y criterios de aceptación. |
| Recover the latest authorized checkpoint for project Nova and tell me where to resume. | <span lang="fa" dir="rtl">آخرین چک‌پوینت مجاز پروژه <span dir="ltr">Nova</span> را بازیابی کن و بگو از کجا ادامه بدهیم.</span> | Recupera el último punto de control autorizado del proyecto Nova e indícame por dónde continuar. |
| Check whether anything relevant has changed since our last checkpoint before continuing. | <span lang="fa" dir="rtl">قبل از ادامه، بررسی کن از آخرین چک‌پوینت ما چه تغییرات مرتبطی رخ داده است.</span> | Antes de continuar, comprueba si hubo cambios relevantes desde nuestro último punto de control. |
| Compare my new request with existing issues, completed work and prior decisions; propose only the remaining work. | <span lang="fa" dir="rtl">درخواست جدیدم را با ایشوهای موجود، کارهای تکمیل‌شده و تصمیمات قبلی مقایسه کن و فقط کارهای باقی‌مانده را پیشنهاد بده.</span> | Compara mi nueva solicitud con las incidencias existentes, el trabajo terminado y las decisiones previas; propón solo el trabajo pendiente. |
| Prepare a two-week project plan with dependencies, risks and measurable acceptance criteria. | <span lang="fa" dir="rtl">یک برنامه دوهفته‌ای با وابستگی‌ها، ریسک‌ها و معیارهای پذیرش قابل اندازه‌گیری تهیه کن.</span> | Prepara un plan de dos semanas con dependencias, riesgos y criterios de aceptación medibles. |
| Prepare a checkpoint containing verified results, open items, blockers and next actions; show it before saving. | <span lang="fa" dir="rtl">چک‌پوینتی شامل نتایج تأییدشده، موارد باز، موانع و اقدامات بعدی آماده کن و پیش از ذخیره نشانم بده.</span> | Prepara un punto de control con resultados verificados, asuntos abiertos, bloqueos y próximos pasos; muéstramelo antes de guardarlo. |
| Save the checkpoint I just approved in the authorized project context and verify the committed result. | <span lang="fa" dir="rtl">چک‌پوینتی را که همین الان تأیید کردم در <span dir="ltr">Context</span> مجاز پروژه ذخیره کن و نتیجه ثبت‌شده را بررسی کن.</span> | Guarda el punto de control que acabo de aprobar en el contexto autorizado del proyecto y verifica el resultado registrado. |
| Prepare a handoff for another team member or AI assistant without exposing restricted information. | <span lang="fa" dir="rtl">برای تحویل کار به عضو دیگر تیم یا یک دستیار هوش مصنوعی، خلاصه‌ای آماده کن که اطلاعات محدودشده را افشا نکند.</span> | Prepara un traspaso para otro miembro del equipo o asistente de IA sin exponer información restringida. |

### Tasks, issues and workflows

| English prompt | <span lang="fa" dir="rtl">پرامپت فارسی</span> | Prompt en español |
| :--- | ---: | :--- |
| List my open tasks grouped by project and workflow stage. | <span lang="fa" dir="rtl">کارهای باز من را بر اساس پروژه و مرحله گردش کار دسته‌بندی کن.</span> | Enumera mis tareas abiertas agrupadas por proyecto y etapa del flujo de trabajo. |
| Draft a task to update the onboarding guide; include acceptance criteria and check for duplicates. | <span lang="fa" dir="rtl">پیش‌نویس کاری برای به‌روزرسانی راهنمای شروع تهیه کن؛ معیار پذیرش را بنویس و موارد تکراری را بررسی کن.</span> | Redacta una tarea para actualizar la guía de incorporación; incluye criterios de aceptación y comprueba si hay duplicados. |
| Break this epic into smaller work items and show their dependencies before creating them. | <span lang="fa" dir="rtl">این <span dir="ltr">Epic</span> را به کارهای کوچک‌تر تقسیم کن و قبل از ایجادشان وابستگی‌ها را نشان بده.</span> | Divide esta épica en elementos de trabajo más pequeños y muestra sus dependencias antes de crearlos. |
| Find overdue and blocked tasks in project Nova and explain what is preventing progress. | <span lang="fa" dir="rtl">کارهای عقب‌افتاده و مسدود پروژه <span dir="ltr">Nova</span> را پیدا کن و توضیح بده چه چیزی مانع پیشرفت شده است.</span> | Encuentra las tareas atrasadas y bloqueadas del proyecto Nova y explica qué impide avanzar. |
| Check whether issue #125 can move to the next allowed workflow stage; show the required conditions. | <span lang="fa" dir="rtl">بررسی کن آیا ایشوی شماره ۱۲۵ می‌تواند به مرحله مجاز بعدی منتقل شود و شرایط لازم را نشان بده.</span> | Comprueba si la incidencia #125 puede pasar a la siguiente etapa permitida y muestra las condiciones necesarias. |
| Move the approved issue to the permitted next stage and verify its native status. | <span lang="fa" dir="rtl">ایشوی تأییدشده را به مرحله مجاز بعدی منتقل کن و وضعیت واقعی آن را بررسی کن.</span> | Mueve la incidencia aprobada a la siguiente etapa permitida y verifica su estado nativo. |
| Find unassigned tasks and suggest owners based on verified roles; do not assign anyone yet. | <span lang="fa" dir="rtl">کارهای بدون مسئول را پیدا کن و بر اساس نقش‌های تأییدشده مسئول پیشنهاد بده؛ هنوز کسی را منصوب نکن.</span> | Encuentra tareas sin asignar y sugiere responsables según los roles verificados; todavía no asignes a nadie. |
| Summarize completed work this week and link the supporting issues or pull requests. | <span lang="fa" dir="rtl">کارهای تکمیل‌شده این هفته را خلاصه کن و لینک ایشوها یا <span dir="ltr">Pull Request</span>های مرتبط را بده.</span> | Resume el trabajo completado esta semana y enlaza las incidencias o solicitudes de incorporación correspondientes. |

### Business and new ventures

| English prompt | <span lang="fa" dir="rtl">پرامپت فارسی</span> | Prompt en español |
| :--- | ---: | :--- |
| Help me evaluate a new online service idea; identify assumptions, target customers and validation experiments. | <span lang="fa" dir="rtl">کمکم کن یک ایده سرویس آنلاین را ارزیابی کنیم؛ فرضیات، مشتریان هدف و آزمایش‌های اعتبارسنجی را مشخص کن.</span> | Ayúdame a evaluar una nueva idea de servicio en línea; identifica supuestos, clientes objetivo y experimentos de validación. |
| Draft a business launch plan with market validation, pricing hypotheses, operations and launch milestones. | <span lang="fa" dir="rtl">پیش‌نویس برنامه راه‌اندازی کسب‌وکار را با اعتبارسنجی بازار، فرضیات قیمت‌گذاری، عملیات و نقاط عطف تهیه کن.</span> | Redacta un plan de lanzamiento con validación de mercado, hipótesis de precios, operaciones e hitos. |
| Identify the business risks in our existing project records and propose mitigation tasks. | <span lang="fa" dir="rtl">ریسک‌های تجاری موجود در سوابق پروژه را پیدا کن و کارهایی برای کاهش آن‌ها پیشنهاد بده.</span> | Identifica los riesgos comerciales en los registros existentes del proyecto y propone tareas para mitigarlos. |
| Prepare a decision matrix comparing three possible business models using the assumptions I provided. | <span lang="fa" dir="rtl">با فرضیاتی که داده‌ام، ماتریس تصمیم‌گیری برای مقایسه سه مدل کسب‌وکار آماده کن.</span> | Prepara una matriz de decisión que compare tres modelos de negocio con los supuestos que te proporcioné. |
| Turn the approved launch plan into a proposed backlog without duplicating existing work. | <span lang="fa" dir="rtl">برنامه تأییدشده راه‌اندازی را بدون تکرار کارهای موجود به <span dir="ltr">Backlog</span> پیشنهادی تبدیل کن.</span> | Convierte el plan de lanzamiento aprobado en una propuesta de trabajo pendiente sin duplicar tareas existentes. |

### Product management and requirements

| English prompt | <span lang="fa" dir="rtl">پرامپت فارسی</span> | Prompt en español |
| :--- | ---: | :--- |
| Show the products, associated projects and current roadmap that I am permitted to see. | <span lang="fa" dir="rtl">محصولات، پروژه‌های مرتبط و نقشه راه فعلی را که اجازه مشاهده‌شان دارم نشان بده.</span> | Muéstrame los productos, los proyectos asociados y la hoja de ruta actual que tengo permiso para consultar. |
| Help me define a new product with software, hardware and documentation workstreams; preview the structure. | <span lang="fa" dir="rtl">کمکم کن محصول جدیدی با بخش‌های نرم‌افزار، سخت‌افزار و مستندات تعریف کنیم و پیش‌نمایش ساختار را نشان بده.</span> | Ayúdame a definir un producto nuevo con líneas de trabajo de software, hardware y documentación; muestra la estructura propuesta. |
| Prioritize the existing feature requests by customer value, effort and dependencies using available evidence. | <span lang="fa" dir="rtl">درخواست‌های قابلیت موجود را با توجه به ارزش برای مشتری، میزان تلاش و وابستگی‌ها و بر اساس شواهد موجود اولویت‌بندی کن.</span> | Prioriza las solicitudes de funcionalidades existentes por valor para el cliente, esfuerzo y dependencias según la evidencia disponible. |
| Trace requirement R-12 to its implementation tasks, tests and unresolved gaps. | <span lang="fa" dir="rtl">نیازمندی <span dir="ltr">R-12</span> را تا کارهای پیاده‌سازی، تست‌ها و شکاف‌های حل‌نشده ردیابی کن.</span> | Rastrea el requisito R-12 hasta sus tareas de implementación, pruebas y brechas pendientes. |
| Prepare an impact assessment for adding a new feature to this product. | <span lang="fa" dir="rtl">برای افزودن یک قابلیت جدید به این محصول، ارزیابی تأثیر تهیه کن.</span> | Prepara una evaluación del impacto de añadir una funcionalidad nueva a este producto. |
| Preview the authorized provisioning request for the approved product and report which owner actions are still required. | <span lang="fa" dir="rtl">درخواست ایجاد ساختار محصول تأییدشده را پیش‌نمایش کن و بگو چه اقداماتی هنوز باید توسط مالک انجام شود.</span> | Muestra la solicitud de aprovisionamiento autorizada para el producto aprobado e indica qué acciones del propietario siguen siendo necesarias. |

### Customer support and tickets

| English prompt | <span lang="fa" dir="rtl">پرامپت فارسی</span> | Prompt en español |
| :--- | ---: | :--- |
| Show the open support tickets I am authorized to view, grouped by priority. | <span lang="fa" dir="rtl">تیکت‌های پشتیبانی بازی را که مجاز به مشاهده هستم بر اساس اولویت دسته‌بندی کن.</span> | Muéstrame los tickets de soporte abiertos que tengo permiso para ver, agrupados por prioridad. |
| Draft a support ticket for a customer who cannot sign in; use fictional data and check for duplicates. | <span lang="fa" dir="rtl">برای مشتری‌ای که نمی‌تواند وارد حساب شود پیش‌نویس تیکت تهیه کن؛ از اطلاعات فرضی استفاده کن و موارد تکراری را بررسی کن.</span> | Redacta un ticket para un cliente que no puede iniciar sesión; usa datos ficticios y comprueba si hay duplicados. |
| Review ticket #42 and summarize its issue, current stage and missing information. | <span lang="fa" dir="rtl">تیکت شماره ۴۲ را بررسی کن و مشکل، مرحله فعلی و اطلاعات ناقص آن را خلاصه کن.</span> | Revisa el ticket #42 y resume el problema, su etapa actual y la información que falta. |
| Find related support tickets and suggest whether they should be linked to an existing engineering issue. | <span lang="fa" dir="rtl">تیکت‌های مرتبط را پیدا کن و پیشنهاد بده آیا باید به یک ایشوی مهندسی موجود لینک شوند یا نه.</span> | Encuentra tickets relacionados y sugiere si deben vincularse a una incidencia de ingeniería existente. |
| Prepare an engineering escalation with reproducible steps, expected behavior and sanitized evidence. | <span lang="fa" dir="rtl">برای ارجاع به مهندسی، مراحل بازتولید، رفتار مورد انتظار و شواهد پاک‌سازی‌شده را آماده کن.</span> | Prepara una escalación a ingeniería con pasos reproducibles, comportamiento esperado y evidencia depurada. |
| Draft a customer response explaining the current status without exposing internal information or promising a resolution date. | <span lang="fa" dir="rtl">پاسخی برای مشتری آماده کن که وضعیت فعلی را بدون افشای اطلاعات داخلی یا وعده تاریخ رفع مشکل توضیح دهد.</span> | Redacta una respuesta al cliente que explique el estado actual sin revelar información interna ni prometer una fecha de resolución. |
| Prepare the ticket for closure and check the required resolution evidence and permitted workflow transition. | <span lang="fa" dir="rtl">تیکت را برای بسته‌شدن آماده کن و شواهد لازم برای رفع مشکل و انتقال مجاز گردش کار را بررسی کن.</span> | Prepara el ticket para su cierre y comprueba la evidencia de resolución y la transición permitida del flujo de trabajo. |

### Documentation, decisions and knowledge

| English prompt | <span lang="fa" dir="rtl">پرامپت فارسی</span> | Prompt en español |
| :--- | ---: | :--- |
| Find the approved installation guide for this product and show me the relevant section. | <span lang="fa" dir="rtl">راهنمای نصب تأییدشده این محصول را پیدا کن و بخش مرتبط را نشان بده.</span> | Encuentra la guía de instalación aprobada de este producto y muéstrame la sección pertinente. |
| Create a proposed project charter using our existing documentation conventions. | <span lang="fa" dir="rtl">با استفاده از استانداردهای مستندسازی موجود، منشور پیشنهادی پروژه را تهیه کن.</span> | Prepara una propuesta de acta de constitución del proyecto usando nuestras convenciones de documentación. |
| Draft an architecture decision record with context, alternatives, rationale and consequences. | <span lang="fa" dir="rtl">پیش‌نویس یک <span dir="ltr">ADR</span> شامل زمینه، گزینه‌های جایگزین، دلیل انتخاب و پیامدها تهیه کن.</span> | Redacta un registro de decisión de arquitectura con contexto, alternativas, justificación y consecuencias. |
| Find previous decisions about data storage before proposing another architecture. | <span lang="fa" dir="rtl">قبل از پیشنهاد معماری جدید، تصمیمات قبلی درباره ذخیره‌سازی داده را پیدا کن.</span> | Encuentra decisiones anteriores sobre almacenamiento de datos antes de proponer otra arquitectura. |
| Review the project documents for outdated or duplicated information; propose corrections without editing. | <span lang="fa" dir="rtl">مستندات پروژه را از نظر اطلاعات قدیمی یا تکراری بررسی کن و بدون ویرایش، اصلاحات پیشنهادی را ارائه بده.</span> | Revisa los documentos del proyecto para detectar información desactualizada o duplicada; propone correcciones sin editar. |
| Prepare an English user guide from approved requirements and link the original references. | <span lang="fa" dir="rtl">با استفاده از نیازمندی‌های تأییدشده، راهنمای کاربر انگلیسی تهیه کن و به منابع اصلی لینک بده.</span> | Prepara una guía de usuario en inglés a partir de los requisitos aprobados y enlaza las referencias originales. |
| Draft a public help article and identify any private information that must be removed before publication. | <span lang="fa" dir="rtl">پیش‌نویس مقاله راهنمای عمومی تهیه کن و اطلاعات خصوصی را که قبل از انتشار باید حذف شوند مشخص کن.</span> | Redacta un artículo de ayuda pública e identifica la información privada que debe eliminarse antes de publicarlo. |

### Software engineering and architecture (optional modules)

| English prompt | <span lang="fa" dir="rtl">پرامپت فارسی</span> | Prompt en español |
| :--- | ---: | :--- |
| Review the authorized repository and explain the relevant architecture before proposing a change. | <span lang="fa" dir="rtl"><span dir="ltr">Repository</span> مجاز را بررسی کن و قبل از پیشنهاد تغییر، معماری مرتبط را توضیح بده.</span> | Revisa el repositorio autorizado y explica la arquitectura pertinente antes de proponer un cambio. |
| Propose a modular architecture for a new service using the project's approved technology stack. | <span lang="fa" dir="rtl">برای یک سرویس جدید با فناوری‌های تأییدشده پروژه، معماری ماژولار پیشنهاد بده.</span> | Propón una arquitectura modular para un servicio nuevo usando la tecnología aprobada del proyecto. |
| Investigate the reported bug, identify likely causes and propose a minimal fix with tests. | <span lang="fa" dir="rtl">باگ گزارش‌شده را بررسی کن، علت‌های احتمالی را مشخص کن و یک اصلاح حداقلی همراه با تست پیشنهاد بده.</span> | Investiga el error reportado, identifica posibles causas y propone una corrección mínima con pruebas. |
| Prepare a code change for the approved issue; preserve the existing conventions and show the diff. | <span lang="fa" dir="rtl">تغییر کد مربوط به ایشوی تأییدشده را آماده کن؛ استانداردهای موجود را حفظ کن و <span dir="ltr">Diff</span> را نشان بده.</span> | Prepara un cambio de código para la incidencia aprobada; conserva las convenciones existentes y muestra las diferencias. |
| Review this pull request for correctness, security, performance and missing tests; do not merge it. | <span lang="fa" dir="rtl">این <span dir="ltr">Pull Request</span> را از نظر صحت، امنیت، کارایی و تست‌های ناقص بررسی کن؛ آن را <span dir="ltr">Merge</span> نکن.</span> | Revisa esta solicitud de incorporación por corrección, seguridad, rendimiento y pruebas faltantes; no la fusiones. |
| Design a database migration plan with rollback and data validation steps. | <span lang="fa" dir="rtl">برنامه مهاجرت دیتابیس را همراه با مراحل بازگشت و اعتبارسنجی داده طراحی کن.</span> | Diseña un plan de migración de base de datos con pasos de reversión y validación de datos. |
| Analyze dependency updates and identify breaking changes before recommending upgrades. | <span lang="fa" dir="rtl">به‌روزرسانی وابستگی‌ها را تحلیل کن و پیش از پیشنهاد ارتقا، تغییرات ناسازگار را مشخص کن.</span> | Analiza las actualizaciones de dependencias e identifica cambios incompatibles antes de recomendar mejoras. |
| Create a test plan for the current feature and clearly distinguish tests performed from tests not run. | <span lang="fa" dir="rtl">برای قابلیت فعلی برنامه تست تهیه کن و تست‌های انجام‌شده را از تست‌های اجرا‌نشده جدا کن.</span> | Crea un plan de pruebas para la funcionalidad actual y distingue claramente las pruebas ejecutadas de las no realizadas. |

### CI/CD and release management (optional modules)

| English prompt | <span lang="fa" dir="rtl">پرامپت فارسی</span> | Prompt en español |
| :--- | ---: | :--- |
| Show the latest available CI results for this commit and summarize any failed jobs. | <span lang="fa" dir="rtl">آخرین نتایج قابل دسترسی <span dir="ltr">CI</span> برای این <span dir="ltr">Commit</span> را نشان بده و <span dir="ltr">Job</span>های ناموفق را خلاصه کن.</span> | Muéstrame los resultados de CI disponibles más recientes para este commit y resume los trabajos fallidos. |
| Analyze the failed build logs and suggest a fix without rerunning or deploying anything. | <span lang="fa" dir="rtl">لاگ‌های <span dir="ltr">Build</span> ناموفق را تحلیل کن و بدون اجرای مجدد یا <span dir="ltr">Deploy</span>، اصلاح پیشنهاد بده.</span> | Analiza los registros de compilación fallida y sugiere una solución sin repetir ejecuciones ni desplegar nada. |
| Draft a CI/CD pipeline appropriate for this repository, including validation and approval gates. | <span lang="fa" dir="rtl">پیش‌نویس <span dir="ltr">Pipeline</span> مناسب <span dir="ltr">CI/CD</span> برای این <span dir="ltr">Repository</span> را با مراحل اعتبارسنجی و تأیید تهیه کن.</span> | Redacta una canalización de CI/CD adecuada para este repositorio, con controles de validación y aprobación. |
| Prepare release notes from verified changes and linked issues since the previous release. | <span lang="fa" dir="rtl">یادداشت‌های انتشار را از تغییرات تأییدشده و ایشوهای مرتبط از آخرین <span dir="ltr">Release</span> تهیه کن.</span> | Prepara notas de versión a partir de cambios verificados e incidencias vinculadas desde la versión anterior. |
| Review release readiness, including test evidence, unresolved defects and rollback requirements. | <span lang="fa" dir="rtl">آمادگی انتشار را با توجه به شواهد تست، ایرادهای حل‌نشده و الزامات بازگشت بررسی کن.</span> | Revisa la preparación para el lanzamiento, incluida la evidencia de pruebas, defectos pendientes y requisitos de reversión. |

### Hardware engineering (optional module)

| English prompt | <span lang="fa" dir="rtl">پرامپت فارسی</span> | Prompt en español |
| :--- | ---: | :--- |
| Help me define a smart sensor prototype, including functional requirements and environmental constraints. | <span lang="fa" dir="rtl">کمکم کن نمونه اولیه یک حسگر هوشمند را با نیازمندی‌های عملکردی و محدودیت‌های محیطی تعریف کنیم.</span> | Ayúdame a definir un prototipo de sensor inteligente, con requisitos funcionales y restricciones ambientales. |
| Prepare a hardware design review checklist for power, interfaces, thermal behavior and reliability. | <span lang="fa" dir="rtl">چک‌لیست بازبینی طراحی سخت‌افزار برای تغذیه، رابط‌ها، رفتار حرارتی و قابلیت اطمینان تهیه کن.</span> | Prepara una lista de revisión de diseño de hardware para alimentación, interfaces, comportamiento térmico y fiabilidad. |
| Review the available bill of materials and identify components with missing specifications or supply risks. | <span lang="fa" dir="rtl">لیست قطعات موجود را بررسی کن و قطعات دارای مشخصات ناقص یا ریسک تأمین را مشخص کن.</span> | Revisa la lista de materiales disponible e identifica componentes con especificaciones incompletas o riesgos de suministro. |
| Draft a prototype verification plan with measurement methods and pass/fail criteria. | <span lang="fa" dir="rtl">پیش‌نویس برنامه اعتبارسنجی نمونه اولیه را با روش‌های اندازه‌گیری و معیار قبول یا رد تهیه کن.</span> | Redacta un plan de verificación del prototipo con métodos de medición y criterios de aceptación o rechazo. |
| Record the proposed component substitution and its impact on cost, compatibility and testing. | <span lang="fa" dir="rtl">تعویض پیشنهادی قطعه و تأثیر آن بر هزینه، سازگاری و تست را مستند کن.</span> | Documenta la sustitución propuesta del componente y su impacto en coste, compatibilidad y pruebas. |
| Recover the last approved hardware revision and identify which design and test activities remain. | <span lang="fa" dir="rtl">آخرین نسخه تأییدشده سخت‌افزار را بازیابی کن و فعالیت‌های طراحی و تست باقی‌مانده را مشخص کن.</span> | Recupera la última revisión aprobada del hardware e identifica las actividades de diseño y pruebas pendientes. |

### Manufacturing and quality (optional modules)

| English prompt | <span lang="fa" dir="rtl">پرامپت فارسی</span> | Prompt en español |
| :--- | ---: | :--- |
| Prepare a pilot manufacturing plan from the approved design and available process documents. | <span lang="fa" dir="rtl">با استفاده از طراحی تأییدشده و مستندات فرایند موجود، برنامه تولید آزمایشی تهیه کن.</span> | Prepara un plan de fabricación piloto a partir del diseño aprobado y los documentos de proceso disponibles. |
| Draft a production work instruction with inspection points and required records. | <span lang="fa" dir="rtl">پیش‌نویس دستورالعمل تولید را با نقاط بازرسی و سوابق لازم تهیه کن.</span> | Redacta una instrucción de fabricación con puntos de inspección y registros obligatorios. |
| Summarize open quality defects and group them by process stage and severity. | <span lang="fa" dir="rtl">ایرادهای باز کیفی را خلاصه کن و بر اساس مرحله فرایند و شدت دسته‌بندی کن.</span> | Resume los defectos de calidad abiertos y agrúpalos por etapa del proceso y gravedad. |
| Prepare a nonconformance report from the evidence I provided and propose corrective actions. | <span lang="fa" dir="rtl">با شواهدی که داده‌ام گزارش عدم انطباق تهیه کن و اقدامات اصلاحی پیشنهاد بده.</span> | Prepara un informe de no conformidad con la evidencia que te proporcioné y propone acciones correctivas. |
| Trace this engineering change to affected manufacturing instructions and inspection requirements. | <span lang="fa" dir="rtl">این تغییر مهندسی را تا دستورالعمل‌های تولید و الزامات بازرسی تحت تأثیر ردیابی کن.</span> | Rastrea este cambio de ingeniería hasta las instrucciones de fabricación y los requisitos de inspección afectados. |
| Review first-article inspection evidence and report missing records without marking unverified items as passed. | <span lang="fa" dir="rtl">شواهد بازرسی اولین نمونه تولیدی را بررسی کن و سوابق ناقص را بدون تأیید موارد بررسی‌نشده گزارش بده.</span> | Revisa la evidencia de inspección de la primera pieza e informa de los registros faltantes sin aprobar elementos no verificados. |

### Infrastructure and IT (optional modules)

| English prompt | <span lang="fa" dir="rtl">پرامپت فارسی</span> | Prompt en español |
| :--- | ---: | :--- |
| Prepare an infrastructure change plan for adding a new server, including security, backup and rollback. | <span lang="fa" dir="rtl">برای افزودن سرور جدید، برنامه تغییر زیرساخت را همراه با امنیت، پشتیبان‌گیری و بازگشت تهیه کن.</span> | Prepara un plan de cambio de infraestructura para añadir un servidor, con seguridad, copias de respaldo y reversión. |
| Review documented network segments and identify potential gaps in the approved design. | <span lang="fa" dir="rtl">بخش‌بندی‌های مستند شبکه را بررسی کن و شکاف‌های احتمالی طراحی تأییدشده را مشخص کن.</span> | Revisa los segmentos de red documentados e identifica posibles brechas en el diseño aprobado. |
| Summarize this IT incident from the supplied logs and propose investigation steps. | <span lang="fa" dir="rtl">این رخداد <span dir="ltr">IT</span> را بر اساس لاگ‌های ارائه‌شده خلاصه کن و مراحل بررسی پیشنهاد بده.</span> | Resume este incidente de TI a partir de los registros proporcionados y propone pasos de investigación. |
| Prepare a backup and disaster recovery test checklist; distinguish documented policy from actual verification. | <span lang="fa" dir="rtl">چک‌لیست تست پشتیبان‌گیری و بازیابی بحران تهیه کن و سیاست مستند را از اعتبارسنجی واقعی جدا کن.</span> | Prepara una lista de pruebas de respaldo y recuperación ante desastres; distingue la política documentada de la verificación real. |
| Review pending IT maintenance tasks and recommend an order based on risk and dependencies. | <span lang="fa" dir="rtl">کارهای نگهداری <span dir="ltr">IT</span> در انتظار را بررسی کن و بر اساس ریسک و وابستگی ترتیب انجام پیشنهاد بده.</span> | Revisa las tareas pendientes de mantenimiento de TI y recomienda un orden según riesgo y dependencias. |

### Management, reporting and administration

| English prompt | <span lang="fa" dir="rtl">پرامپت فارسی</span> | Prompt en español |
| :--- | ---: | :--- |
| Prepare a weekly management report covering authorized projects, milestones, blockers and next steps. | <span lang="fa" dir="rtl">گزارش هفتگی مدیریت شامل پروژه‌های مجاز، نقاط عطف، موانع و اقدامات بعدی تهیه کن.</span> | Prepara un informe semanal de gestión sobre proyectos autorizados, hitos, bloqueos y próximos pasos. |
| Compare the progress of my active projects and flag those at risk based on verified records. | <span lang="fa" dir="rtl">پیشرفت پروژه‌های فعال من را مقایسه کن و بر اساس سوابق تأییدشده پروژه‌های در معرض ریسک را مشخص کن.</span> | Compara el progreso de mis proyectos activos e identifica los que están en riesgo según registros verificados. |
| Show workload by authorized team member and identify possible bottlenecks without changing assignments. | <span lang="fa" dir="rtl">حجم کار اعضای مجاز تیم را نشان بده و بدون تغییر مسئولیت‌ها، گلوگاه‌های احتمالی را مشخص کن.</span> | Muestra la carga de trabajo por miembro autorizado del equipo e identifica posibles cuellos de botella sin cambiar asignaciones. |
| Prepare an executive summary of open customer issues and their product impact without exposing private details. | <span lang="fa" dir="rtl">خلاصه مدیریتی تیکت‌های باز مشتریان و اثر آن‌ها بر محصول را بدون افشای جزئیات خصوصی تهیه کن.</span> | Prepara un resumen ejecutivo de incidencias abiertas de clientes y su impacto en el producto sin revelar detalles privados. |
| Review the proposed organization structure and explain the standard onboarding and approval steps. | <span lang="fa" dir="rtl">ساختار پیشنهادی سازمان را بررسی کن و مراحل استاندارد شروع کار و تأیید را توضیح بده.</span> | Revisa la estructura organizativa propuesta y explica los pasos estándar de incorporación y aprobación. |
| Explain what access a new technician needs for their assigned project; propose least privilege without granting access. | <span lang="fa" dir="rtl">توضیح بده تکنسین جدید برای پروژه واگذارشده چه دسترسی لازم دارد؛ حداقل دسترسی را بدون اعطای آن پیشنهاد بده.</span> | Explica qué acceso necesita un técnico nuevo para su proyecto asignado; propone el mínimo privilegio sin conceder acceso. |
| Check the current installed Assistant version and enabled modules, and report discrepancies without modifying settings. | <span lang="fa" dir="rtl">نسخه نصب‌شده فعلی دستیار و ماژول‌های فعال را بررسی کن و اختلاف‌ها را بدون تغییر تنظیمات گزارش بده.</span> | Comprueba la versión instalada del asistente y los módulos habilitados, e informa de discrepancias sin modificar la configuración. |
| Summarize approved changes, outstanding approvals and the next verified checkpoint for my accessible projects. | <span lang="fa" dir="rtl">تغییرات تأییدشده، تأییدهای باقی‌مانده و چک‌پوینت معتبر بعدی پروژه‌های قابل دسترسی من را خلاصه کن.</span> | Resume los cambios aprobados, las aprobaciones pendientes y el próximo punto de control verificado de mis proyectos accesibles. |

## Continue a real project in three steps

Use a recovery prompt first, discuss and approve the next action, then explicitly authorize a checkpoint save when the results are verified. This keeps native work records authoritative and avoids redoing completed work. See [Assistant modules](modular-assistant.md), [user guideline](user-guideline.md) and [project continuity contract](../plugins/aio-workspace-assistant/references/project-continuity.md).
