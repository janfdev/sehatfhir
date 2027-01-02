# SehatFHIR — greenfield architecture spec (AEL), authored before code.
# Source of intent: ../spek-sehatfhir.md (draft, 2026-12-02).
# impl.Bind entries land with the code and tests they name.
# RULE (owner, 2027-01-01): every feature change updates this spec in the
# same commit — requirements, decisions, binds — then ael check --depth.
# Open product decisions (repo name/visibility, STT+LLM provider, deploy
# target, seed-data approval) are deliberately not encoded as facts here.

import ael
import ael.impl
import ael.ref

# ---------------------------------------------------------------- requirements

ael.Requirement("fhir_r4_api") {
    title = "FHIR R4 resource API"
    statement = "The system exposes Patient, Encounter, Observation, Condition, MedicationRequest, and Composition as standard FHIR R4 resources."
}

ael.Requirement("complete_encounter_bundle") {
    title = "Complete encounter Bundle"
    statement = "One complete clinic visit travels as a single FHIR transaction Bundle and reads back through Patient $everything."
}

ael.Requirement("reviewed_ai_scribe") {
    title = "Reviewed AI scribe"
    statement = "Consultation audio becomes a structured SOAP draft that a doctor reviews and corrects before it is saved."
}

ael.Requirement("rbac_and_audit") {
    title = "RBAC and audit log"
    statement = "Doctor, nurse, and admin roles gate every medical-record access, and each read or write leaves an audit entry."
}

ael.Requirement("clinic_dashboard") {
    title = "Clinic dashboard"
    statement = "The dashboard shows today's visits, the queue, the five most common diagnoses, and simple medicine stock."
}

# ----------------------------------------------------------------- constraints

ael.Constraint("dummy_data_only") {
    category = "policy"
    title = "Dummy data only"
    statement = "SehatFHIR is a portfolio demo, so it stores only fictional seed patients and never real patient data."
    scope = [ref.component("api_server"), ref.component("data_layer"), ref.component("scribe")]
    description = "No regulatory-compliance claim (UU PDP / Permenkes) and no real SATUSEHAT integration in the MVP; seed data is fictional and marked as such."
}

ael.Constraint("fhir_r4_compatibility") {
    category = "compatibility"
    title = "FHIR R4 compatibility"
    statement = "Every stored and returned clinical resource conforms to its HL7 FHIR R4 profile before it crosses the API."
    scope = [ref.component("fhir_core"), ref.component("api_server")]
}

# ------------------------------------------------------------------ interfaces

ael.Interface("fhir_http_api") {
    mechanism = "api"
    compatibility = "HL7 FHIR R4 resource shapes; additive changes only within the MVP"
    title = "FHIR HTTP API"
    statement = "FHIR endpoints return pure FHIR JSON as application/fhir+json, with OperationOutcome bodies for every error response."
    preserves = [ref.invariant("pure_fhir_responses"), ref.invariant("validated_before_storage")]
}

ael.Interface("scribe_draft_contract") {
    mechanism = "api"
    compatibility = "Internal draft schema; versioned with the scribe package"
    title = "Scribe draft contract"
    statement = "The scribe returns a schema-validated SOAP draft plus candidate ICD-10 codes, never a saved medical record."
    preserves = [ref.invariant("human_review_before_soap_saved")]
}

# ------------------------------------------------------------------ invariants

ael.Invariant("validated_before_storage") {
    category = "safety"
    title = "Validated before storage"
    statement = "No clinical resource reaches storage until the FHIR core validates it against its R4 profile."
    scope = [ref.component("fhir_core"), ref.component("data_layer"), ref.component("api_server")]
    description = "Validation failures return an OperationOutcome and write nothing. Verifier test lands with Milestone 1 (POST /api/fhir/Patient round-trip)."
}

ael.Invariant("human_review_before_soap_saved") {
    category = "safety"
    title = "Human review before saving"
    statement = "AI-generated SOAP text enters the medical record only after a doctor reviews, corrects, and approves it."
    scope = [ref.component("scribe"), ref.component("api_server"), ref.component("web_app")]
    description = "The scribe package has no path to storage; only the API review operation persists an approved Composition. Verifier test lands with the scribe milestone."
}

ael.Invariant("audio_not_retained") {
    category = "security"
    title = "Audio not retained"
    statement = "Original consultation audio is discarded once transcription finishes and is never written to durable storage."
    scope = [ref.component("scribe"), ref.component("api_server")]
    description = "Verifier test lands with the scribe milestone."
}

ael.Invariant("role_authorized_access") {
    category = "security"
    title = "Role-authorized access"
    statement = "Every medical-record read or write first checks that the session role may perform that action."
    scope = [ref.component("api_server")]
    description = "Roles are admin, doctor, nurse, and pharmacist (login landed 2027-01-01; menu visibility follows role). Verifier test still pending."
}

ael.Invariant("every_record_access_audited") {
    category = "security"
    title = "Every access audited"
    statement = "Each medical-record read or write appends an audit entry naming who acted, when, and on which resource."
    scope = [ref.component("api_server"), ref.component("data_layer")]
    description = "Verifier tests land with the RBAC/audit milestone."
}

ael.Invariant("pure_fhir_responses") {
    category = "consistency"
    title = "Pure FHIR responses"
    statement = "FHIR endpoints return bare FHIR resources without a custom envelope, and errors return OperationOutcome resources."
    scope = [ref.component("api_server"), ref.component("fhir_core")]
}

ael.Invariant("bundle_all_or_nothing") {
    category = "consistency"
    title = "Bundle all or nothing"
    statement = "A transaction Bundle either persists the whole visit or persists none of it, never a partial visit."
    scope = [ref.component("api_server"), ref.component("data_layer"), ref.component("fhir_core")]
    description = "Encoded from FHIR transaction semantics; confirm before Milestone 2 implements the Bundle endpoint."
}

ael.Invariant("one_primary_diagnosis") {
    category = "consistency"
    title = "One primary diagnosis"
    statement = "Each Encounter carries at most one primary Condition, coded in ICD-10 with its clinical note."
    scope = [ref.component("fhir_core"), ref.component("data_layer")]
}

# ------------------------------------------------------------------ components

ael.Component("fhir_core") {
    runtime = "typescript_package"
    title = "FHIR core package"
    statement = "The FHIR core defines resource types, validates R4 profiles, and maps between stored rows and FHIR resources."
    description = "Planned home: packages/fhir. Pure and I/O-free so validation is unit-testable without a database or network."
    forbids = [
        ael.Forbid(ref.component("web_app")) { reason = "The FHIR core stays framework-free; the web app depends on it, never the reverse." }
        ael.Forbid(ref.component("api_server")) { reason = "The FHIR core stays framework-free; the API server depends on it, never the reverse." }
        ael.Forbid(ref.component("scribe")) { reason = "Clinical resource rules must not depend on AI drafting code." }
        ael.Forbid(ref.component("data_layer")) { reason = "Validation and mapping stay pure; persistence depends on the core, not the reverse." }
        ael.Forbid(ref.component("external_ai_provider")) { reason = "Resource validation never calls an external AI service." }
    ]
    satisfies = [ref.requirement("fhir_r4_api")]
    preserves = [
        ref.invariant("validated_before_storage")
        ref.invariant("pure_fhir_responses")
        ref.invariant("one_primary_diagnosis")
    ]
}

ael.Component("data_layer") {
    runtime = "postgresql_drizzle"
    title = "Data layer"
    statement = "The data layer stores validated FHIR resource JSON with index columns, plus migrations, seed data, and the audit log."
    description = "Planned home: db/ (Drizzle migrations and fictional Indonesian seed patients, pending seed approval)."
    uses = [
        ael.Use(ref.component("fhir_core")) { purpose = "Resource types and row-to-FHIR mapping for stored JSON." }
    ]
    forbids = [
        ael.Forbid(ref.component("api_server")) { reason = "Storage must not depend on HTTP handler code." }
        ael.Forbid(ref.component("web_app")) { reason = "Storage must not depend on UI code." }
        ael.Forbid(ref.component("scribe")) { reason = "AI drafts reach storage only through the reviewed API operation, never directly." }
        ael.Forbid(ref.component("external_ai_provider")) { reason = "Persistence never calls an external AI service." }
    ]
    preserves = [
        ref.invariant("validated_before_storage")
        ref.invariant("every_record_access_audited")
        ref.invariant("bundle_all_or_nothing")
        ref.invariant("one_primary_diagnosis")
    ]
}

ael.Component("scribe") {
    runtime = "typescript_package"
    title = "AI scribe package"
    statement = "The scribe transcribes consultation audio and drafts schema-validated SOAP notes with candidate ICD-10 codes for doctor review."
    description = "Planned home: packages/scribe. STT and LLM provider is an open decision; this component is the only caller of that provider."
    implements = [ref.interface("scribe_draft_contract")]
    uses = [
        ael.Use(ref.component("fhir_core")) { purpose = "Composition and Condition shapes for the SOAP draft and ICD-10 candidates." }
        ael.Use(ref.component("external_ai_provider")) { purpose = "Speech-to-text transcription and SOAP structuring." }
    ]
    forbids = [
        ael.Forbid(ref.component("data_layer")) { per = [ref.invariant("human_review_before_soap_saved")] }
        ael.Forbid(ref.component("api_server")) { reason = "The scribe returns drafts; the API server calls it, never the reverse." }
        ael.Forbid(ref.component("web_app")) { reason = "The scribe returns drafts; presentation and approval belong to the web app." }
    ]
    satisfies = [ref.requirement("reviewed_ai_scribe")]
    preserves = [
        ref.invariant("human_review_before_soap_saved")
        ref.invariant("audio_not_retained")
    ]
}

ael.Component("api_server") {
    runtime = "bun_hono"
    title = "API server"
    statement = "The Bun and Hono API server serves the FHIR HTTP API, session RBAC, audit logging, and scribe review persistence."
    description = "Home: apps/api. Session auth with role-based access; no external auth service in the MVP."
    implements = [ref.interface("fhir_http_api")]
    uses = [
        ael.Use(ref.component("fhir_core")) { purpose = "Validate and map every FHIR resource crossing the API." }
        ael.Use(ref.component("data_layer")) { purpose = "Persist and read validated resources and append audit entries." }
        ael.Use(ref.component("scribe")) { purpose = "Request SOAP drafts for doctor review." }
    ]
    forbids = [
        ael.Forbid(ref.component("external_ai_provider")) { reason = "Only the scribe package talks to the AI provider, so prompts and audio handling stay in one auditable place." }
        ael.Forbid(ref.component("web_app")) { reason = "The API server never depends on frontend code; the web app calls it over HTTP." }
    ]
    satisfies = [
        ref.requirement("fhir_r4_api")
        ref.requirement("complete_encounter_bundle")
        ref.requirement("rbac_and_audit")
    ]
    preserves = [
        ref.invariant("validated_before_storage")
        ref.invariant("human_review_before_soap_saved")
        ref.invariant("audio_not_retained")
        ref.invariant("role_authorized_access")
        ref.invariant("every_record_access_audited")
        ref.invariant("pure_fhir_responses")
        ref.invariant("bundle_all_or_nothing")
    ]
}

ael.Component("web_app") {
    runtime = "react_vite_spa"
    title = "Web application"
    statement = "The React and Vite single-page app serves the clinic dashboard, EMR forms, and scribe recorder over the FHIR API."
    description = "Home: apps/web. Talks to the API server over HTTP only; holds no clinical data access of its own."
    consumes = [ref.interface("fhir_http_api")]
    forbids = [
        ael.Forbid(ref.component("data_layer")) { reason = "The browser app never touches storage directly; every record access goes through the audited API." }
        ael.Forbid(ref.component("scribe")) { reason = "SOAP drafts are requested through the API so review and audit stay server-side." }
        ael.Forbid(ref.component("external_ai_provider")) { reason = "Only the scribe package talks to the AI provider, so prompts and audio handling stay in one auditable place." }
    ]
    satisfies = [ref.requirement("clinic_dashboard")]
    preserves = [ref.invariant("human_review_before_soap_saved")]
}

ael.Component("external_ai_provider") {
    external = True
    title = "External AI provider"
    statement = "An external speech-to-text and language-model provider transcribes audio and structures SOAP drafts for the scribe."
    description = "Provider choice (paid API versus free/local) is an open decision; nothing else in the system may depend on it directly."
}

# ----------------------------------------------------------------------- state

ael.State(ref.component("data_layer"), "fhir_resource_store") {
    form = "store"
    persistence = "disk"
    access = "owner_only"
    concurrency = "mvcc"
    title = "FHIR resource store"
    statement = "PostgreSQL rows hold each validated FHIR resource as JSON beside patient, encounter, and code index columns."
    preserves = [ref.invariant("validated_before_storage"), ref.invariant("one_primary_diagnosis")]
}

ael.State(ref.component("data_layer"), "audit_log") {
    form = "log"
    persistence = "disk"
    access = "owner_only"
    concurrency = "append_only"
    title = "Audit log"
    statement = "The append-only audit log records who read or wrote which medical resource and when it happened."
    preserves = [ref.invariant("every_record_access_audited")]
}

ael.State(ref.component("scribe"), "soap_draft") {
    form = "model"
    persistence = "memory"
    access = "owner_only"
    phases = ["drafted", "approved", "discarded"]
    transitions = [
        ael.Transition {
            from = "drafted"
            to = "approved"
            via = [ref.component("api_server").operation("review_and_save_soap")]
            condition = "doctor reviewed and approved the draft"
        }
        ael.Transition {
            from = "drafted"
            to = "discarded"
            via = [ref.component("api_server").operation("review_and_save_soap")]
            condition = "doctor rejected the draft instead of saving it"
        }
    ]
    title = "SOAP draft"
    statement = "A SOAP draft lives only in memory until a doctor approves it into a stored Composition or discards it."
    preserves = [ref.invariant("human_review_before_soap_saved")]
}

# ------------------------------------------------------------------ operations

ael.Operation(ref.component("fhir_core"), "validate_resource") {
    title = "Validate FHIR resource"
    statement = "Validation checks one resource against its FHIR R4 profile and reports every violation as OperationOutcome issues."
    effects = { forbids = ["io", "blocking"] }
    post = ["A resource that passes validation is safe to persist unchanged."]
    errors = {
        InvalidResource = "Profile violations are returned as OperationOutcome issues; nothing is stored."
    }
    preserves = [ref.invariant("validated_before_storage")]
}

ael.Operation(ref.component("data_layer"), "persist_validated_resource") {
    title = "Persist validated resource"
    statement = "Persistence stores one already-validated FHIR resource with its index columns in a single database transaction."
    writes = [ref.component("data_layer").state("fhir_resource_store")]
    effects = ["io"]
    pre = ["The resource passed fhir_core validation in the same request."]
    post = ["The stored JSON round-trips back to the identical FHIR resource."]
    preserves = [ref.invariant("validated_before_storage"), ref.invariant("bundle_all_or_nothing")]
}

ael.Operation(ref.component("data_layer"), "read_resource") {
    title = "Read stored resource"
    statement = "Reads return stored FHIR resources by id or search parameters without reshaping them into a custom format."
    reads = [ref.component("data_layer").state("fhir_resource_store")]
    effects = ["io"]
    preserves = [ref.invariant("pure_fhir_responses")]
}

ael.Operation(ref.component("data_layer"), "append_audit_entry") {
    title = "Append audit entry"
    statement = "Appending records the actor, role, action, resource, and timestamp for one medical-record access."
    writes = [ref.component("data_layer").state("audit_log")]
    effects = ["io"]
    preserves = [ref.invariant("every_record_access_audited")]
}

ael.Operation(ref.component("scribe"), "draft_soap") {
    interface = ref.interface("scribe_draft_contract")
    title = "Draft SOAP note"
    statement = "Drafting transcribes consultation audio, structures a schema-validated SOAP draft, and discards the original audio."
    effects = ["io"]
    pre = ["Audio is a common format (webm, mp3, wav) of at most about ten minutes."]
    post = [
        "The result is a draft for review; no medical record has been written."
        "The original audio no longer exists after transcription."
    ]
    errors = {
        TranscriptionFailed = "The provider error surfaces to the doctor; no partial draft is saved anywhere."
        DraftSchemaInvalid = "Unstructured model output is rejected instead of being shown as a clinical note."
    }
    satisfies = [ref.requirement("reviewed_ai_scribe")]
    preserves = [ref.invariant("human_review_before_soap_saved"), ref.invariant("audio_not_retained")]
}

ael.Operation(ref.component("api_server"), "serve_fhir_request") {
    interface = ref.interface("fhir_http_api")
    title = "Serve FHIR request"
    statement = "Each FHIR request checks the session role, validates writes, persists or reads resources, and appends an audit entry."
    calls = [
        ref.component("fhir_core").operation("validate_resource")
        ref.component("data_layer").operation("persist_validated_resource")
        ref.component("data_layer").operation("read_resource")
        ref.component("data_layer").operation("append_audit_entry")
    ]
    effects = ["io"]
    post = ["Responses are pure FHIR JSON; failures are OperationOutcome with nothing written."]
    errors = {
        Forbidden = "The session role may not perform this action; the attempt is still audited."
        InvalidResource = "Validation issues return as OperationOutcome; storage is untouched."
    }
    satisfies = [ref.requirement("fhir_r4_api"), ref.requirement("rbac_and_audit")]
    preserves = [
        ref.invariant("validated_before_storage")
        ref.invariant("role_authorized_access")
        ref.invariant("every_record_access_audited")
        ref.invariant("pure_fhir_responses")
    ]
}

ael.Operation(ref.component("api_server"), "review_and_save_soap") {
    title = "Review and save SOAP"
    statement = "The doctor reviews and corrects the SOAP draft, and only approval persists it as a Composition on the Encounter."
    calls = [
        ref.component("fhir_core").operation("validate_resource")
        ref.component("data_layer").operation("persist_validated_resource")
        ref.component("data_layer").operation("append_audit_entry")
    ]
    effects = ["io"]
    pre = ["A schema-validated SOAP draft exists and the session role is doctor."]
    post = ["Approval stores one Composition linked to the Encounter; rejection stores nothing."]
    satisfies = [ref.requirement("reviewed_ai_scribe")]
    preserves = [
        ref.invariant("human_review_before_soap_saved")
        ref.invariant("role_authorized_access")
        ref.invariant("every_record_access_audited")
    ]
}

# ----------------------------------------------------------------------- flows

ael.Flow("scribe_review_flow") {
    mode = "pipeline"
    trigger = ref.component("scribe").operation("draft_soap")
    steps = [
        ael.Step(ref.component("scribe").operation("draft_soap")) { action = "Transcribe audio and draft the SOAP note; discard the audio." }
        ael.Step(ref.component("api_server").operation("review_and_save_soap")) { action = "Doctor reviews, corrects, and approves or discards the draft." }
    ]
    title = "Scribe review flow"
    statement = "Audio becomes a SOAP draft first and a stored Composition only after explicit doctor approval."
    satisfies = [ref.requirement("reviewed_ai_scribe")]
    preserves = [ref.invariant("human_review_before_soap_saved"), ref.invariant("audio_not_retained")]
}

ael.Flow("encounter_bundle_flow") {
    mode = "pipeline"
    trigger = ref.component("api_server").operation("serve_fhir_request")
    steps = [
        ael.Step(ref.component("fhir_core").operation("validate_resource")) { action = "Validate every resource in the transaction Bundle." }
        ael.Step(ref.component("data_layer").operation("persist_validated_resource")) { action = "Persist the whole visit in one transaction, or none of it." }
        ael.Step(ref.component("data_layer").operation("append_audit_entry")) { action = "Audit the Bundle write against the acting user." }
    ]
    title = "Encounter Bundle flow"
    statement = "One complete visit validates, persists atomically as a transaction Bundle, and leaves an audit entry."
    satisfies = [ref.requirement("complete_encounter_bundle")]
    preserves = [ref.invariant("bundle_all_or_nothing"), ref.invariant("validated_before_storage")]
}

# ------------------------------------------------------------------- decisions

ael.Decision("store_fhir_json_with_indexes") {
    title = "Store FHIR JSON with indexes"
    statement = "Clinical data is stored as validated FHIR resource JSON with a few index columns, not fully normalized tables."
    rationale = "The API speaks FHIR natively, so storing the resource itself avoids a lossy mapping layer in both directions."
    governs = [ref.component("data_layer"), ref.component("fhir_core")]
    rejected_alternatives = {
        fully_normalized_tables = "Every FHIR field becomes a column and mapping bugs can silently drop resource data."
        custom_json_envelope = "A bespoke response format would break the FHIR interoperability story the project exists to show."
    }
}

ael.Decision("human_in_the_loop_scribe") {
    title = "Human in the loop scribe"
    statement = "The AI scribe only drafts; a doctor approves every SOAP note before it becomes part of the record."
    rationale = "Clinical documentation carries accountability, so an unreviewed model output must never write the medical record."
    governs = [ref.component("scribe"), ref.component("api_server"), ref.component("web_app")]
    motivated_by = [ref.invariant("human_review_before_soap_saved")]
    rejected_alternatives = {
        auto_save_soap = "Saving model output directly risks wrong diagnoses entering the record unnoticed."
    }
}

ael.Decision("session_rbac_without_external_auth") {
    title = "Session RBAC, no external auth"
    statement = "The MVP uses first-party session authentication with doctor, nurse, and admin roles instead of an external auth service."
    rationale = "The demo needs role checks and audit attribution, not a production identity platform."
    governs = [ref.component("api_server")]
    motivated_by = [ref.requirement("rbac_and_audit")]
    rejected_alternatives = {
        external_auth_service = "Adds cost and setup for identity features the portfolio MVP does not demonstrate."
    }
}


ael.Decision("bun_hono_react_vite_stack") {
    title = "Bun Hono React Vite stack"
    statement = "The API runs on Bun with Hono and the web app is a React single-page app built by Vite."
    rationale = "A separate API server keeps the FHIR boundary, RBAC, and audit in one auditable backend while the SPA stays a thin client."
    governs = [ref.component("api_server"), ref.component("web_app")]
    rejected_alternatives = {
        nextjs_fullstack = "One Next.js app blurred the API and UI boundary that the audit and RBAC invariants depend on."
    }
}

# ------------------------------------------------------- implementation binds
# Milestone 1 scaffold (2026-12-14): ownership, code anchors, and the first
# verifiers. Invariants without a verifier yet (human review, audio
# retention, role authorization) stay as lint warnings until their milestone
# lands real tests; do not bind placeholder verifiers to silence them.

impl.Bind(ref.component("fhir_core")) {
    owns = [impl.glob("packages/fhir/src/**")]
    code = [impl.symbol("validateResource")]
}

impl.Bind(ref.component("data_layer")) {
    owns = [impl.glob("db/src/**")]
    code = [impl.symbol("InMemoryFhirRepository")]
}

impl.Bind(ref.component("scribe")) {
    owns = [impl.glob("packages/scribe/src/**")]
    code = [impl.symbol("validateSoapDraft")]
}

impl.Bind(ref.component("api_server")) {
    owns = [impl.glob("apps/api/src/**")]
    code = [impl.symbol("createPatient")]
}

impl.Bind(ref.component("web_app")) {
    owns = [impl.glob("apps/web/src/**")]
    code = [impl.symbol("App")]
}

impl.Bind(ref.component("fhir_core").operation("validate_resource")) {
    code = [impl.symbol("validateResource")]
}

impl.Bind(ref.component("data_layer").operation("persist_validated_resource")) {
    code = [impl.symbol("InMemoryFhirRepository::create")]
}

impl.Bind(ref.component("data_layer").operation("append_audit_entry")) {
    code = [impl.symbol("InMemoryFhirRepository::appendAudit")]
}

impl.Bind(ref.invariant("validated_before_storage")) {
    verified_by = [impl.symbol("fhir_repository::rejects_invalid_patient_before_storage")]
}

impl.Bind(ref.invariant("pure_fhir_responses")) {
    verified_by = [impl.symbol("fhir_service::returns_a_pure_fhir_patient_without_an_envelope")]
}

impl.Bind(ref.invariant("every_record_access_audited")) {
    verified_by = [impl.symbol("fhir_service::audits_patient_creation_and_reads")]
}

# ------------------------------------------------- 2027-01-01 hospital support
# Positioning and stage features landed 2027-01-01: hospital/clinic support
# system (queue, pharmacy pickup, scribe, FHIR, ops dashboard), PostgreSQL
# via Drizzle, Zod input validation, role login, Hairline app-shell + kanban.

ael.Requirement("hospital_support_modules") {
    title = "Hospital support modules"
    statement = "SehatFHIR sits beside existing hospital systems as staged support modules: poli queue, pharmacy pickup queue, AI clinical scribe, FHIR R4 records, and an operational dashboard."
}

ael.Requirement("persistent_postgres_storage") {
    title = "Persistent PostgreSQL storage"
    statement = "Clinical resources, users, audit entries, and the demo waitlist persist in PostgreSQL through Drizzle when DATABASE_URL is configured; in-memory storage is only the local fallback."
}

ael.Decision("postgres_drizzle_zod") {
    title = "PostgreSQL + Drizzle + Zod"
    statement = "PostgreSQL is the durable store, Drizzle is the ORM, and every non-FHIR API input is validated with Zod schemas before it reaches domain logic."
    rationale = "Owner decision 2027-01-01: staged feature build on PostgreSQL with Drizzle, plus Zod validation."
    governs = [ref.component("data_layer"), ref.component("api_server")]
    rejected_alternatives = {
        in_memory_only = "Queue, registration, and waitlist data vanished on restart, which breaks the hospital-support story."
    }
}

ael.Decision("hairline_dashboard_template") {
    title = "Hairline app-shell and kanban"
    statement = "The dashboard frame is the Hairline app-shell template and the queue board is the Hairline kanban-board; menu visibility follows the signed-in role."
    rationale = "Owner decision 2027-01-01: use the Hairline dashboard template directly and adapt it, with per-menu pages and per-role permissions."
    governs = [ref.component("web_app")]
    rejected_alternatives = {
        hand_rolled_shell = "The custom header/sidebar duplicated what the template already provides and looked less like a real dashboard."
    }
}

impl.Bind(ref.component("data_layer").operation("persist_validated_resource")) {
    code = [impl.symbol("PostgresFhirRepository::create")]
}

ael.Requirement("ops_modules") {
    title = "Operational modules"
    statement = "Schedule per poli, medicine stock with low-stock flags, owner report summary, queue call screen, transaction Bundle, and Patient $everything are available as staged support modules."
}

ael.Decision("dashboard_is_summary") {
    title = "Dashboard is a summary, not a board"
    statement = "The first menu is Dashboard: summary cards and charts from every module. The kanban queue board lives only in the Antrean menu."
    rationale = "Owner correction 2027-01-01: Hari ini renamed to Dashboard with summary content, no kanban board there."
    governs = [ref.component("web_app")]
    rejected_alternatives = {
        kanban_on_dashboard = "Duplicated the Antrean menu and hid the summary purpose."
    }
}

ael.Decision("api_auth_gate") {
    title = "API auth gate and role rules"
    statement = "Every /api route requires a session token except login and public waitlist signup; waitlist, stock, pharmacy, and reports enforce roles server-side; CORS is limited to the web origin."
    rationale = "Cloudflare security-audit skill review 2027-01-01: clinical endpoints were reachable without a session and CORS allowed any origin."
    governs = [ref.component("api_server")]
    rejected_alternatives = {
        ui_only_permissions = "Hiding menus does not stop direct API calls."
    }
}

ael.Requirement("report_export_activity") {
    title = "Report export and activity chart"
    statement = "Reports filter by date range and export to CSV per month; the activity chart switches between 7 and 30 days."
}

ael.Requirement("staff_crud") {
    title = "Doctor and user CRUD"
    statement = "Admins create, rename, re-role, reset passwords, and delete doctor and staff accounts; other roles cannot reach the users API."
}

ael.Decision("shadcn_components_only") {
    title = "shadcn components, no native form elements"
    statement = "Forms and tables use shadcn Button, Input, Label, Select, Table, Calendar, and Popover; native input/select/button/table elements are not used in app code."
    rationale = "Owner instruction 2027-01-02: audit all code, no native HTML form elements, calendar from shadcn."
    governs = [ref.component("web_app")]
    rejected_alternatives = {
        native_date_input = "Browser-dependent look, inconsistent with the design system."
    }
}

ael.Requirement("connected_seed") {
    title = "Connected seed data"
    statement = "Admin seed fills every menu with connected data: patients, encounters across 30 days, observations, conditions, prescriptions, and SOAP compositions."
}

ael.Decision("contrast_layout_audit") {
    title = "Better layout and color audit"
    statement = "Small text meets measured contrast (neutral-600 minimum for tiny labels, teal-700 primary at 5.47:1 on white); layout keeps min-w-0, dvh, and grouped spacing."
    rationale = "Owner request 2027-01-02: audit with better-layout and better-colors so no UI color clashes or fails contrast."
    governs = [ref.component("web_app")]
    rejected_alternatives = {
        neutral_400_tiny_text = "Measured 2.52:1 on white, below readable contrast."
    }
}

ael.Requirement("admin_full_crud") {
    title = "Admin full CRUD and user data table"
    statement = "Admin sees every menu and passes every role rule; user management uses the Hairline data table with search, inline edit, and delete; patient cards stay readable."
}

ael.Decision("scalar_api_docs") {
    title = "Scalar API documentation"
    statement = "Backend documentation is OpenAPI 3.1 rendered by Scalar at /docs with /openapi.json, instead of Swagger UI."
    rationale = "Owner chose Scalar 2027-01-02 for modern documentation with a built-in API client."
    governs = [ref.component("api_server")]
    rejected_alternatives = {
        swagger_ui = "Older look, owner asked for modern documentation."
        redoc = "Clean but no try-it client."
    }
}

ael.Requirement("auto_load_skeleton_crud") {
    title = "Auto load, skeleton, full admin CRUD"
    statement = "Lists auto-load with skeletons (no manual load buttons); admin can CRUD users, patients, stock, and poli; API root redirects to Scalar docs; seed covers waitlist too."
}

ael.Requirement("hospital_roles_billing_qris") {
    title = "Owner IT roles, billing, QRIS simulation"
    statement = "Roles include owner (revenue/reports) and IT (user management); finished visits create invoices (doctor fee + medicine); pharmacist generates QRIS and simulates payment; revenue report shows paid totals."
    rationale = "Owner agreed 2027-01-02 to raise SehatFHIR to a hospital support system with owner, IT, pharmacist/cashier QRIS."
}

ael.Decision("hospital_schema_chart") {
    title = "Operational tables plus shadcn chart"
    statement = "Clinical data stays FHIR JSONB; operational data gets relational tables invoices, invoice_items, payments, medicine_stock, poli_schedules. Activity 7/30 day chart uses shadcn chart (Recharts)."
    governs = [ref.component("data_layer"), ref.component("web_app")]
    rationale = "Owner approved design 2027-01-02 and asked for Hairline or shadcn chart."
}
