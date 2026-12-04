# Security Specification — USAER 50 Cuestionario Docente

## 1. Data Invariants

1. **Anonimato Estricto de Docentes**: Los documentos en `/responses/{responseId}` jamás contienen información personal identificable (`email`, `name`, `uid`, `phone`). La lectura (`get`, `list`) y eliminación (`delete`) están estrictamente restringidas al administrador verificado (`rmezag@bcedu.mx` con `email_verified == true` o documento en `/admins/{uid}`).
2. **Integridad Estructural de Respuestas**: Cada documento en `/responses/{responseId}` debe contener exactamente 4 llaves (`answers`, `subscales`, `sessionCode`, `createdAt`), un arreglo `answers` de longitud exacta `20` con enteros entre `0` y `3`, puntajes `subscales` coherentes con la suma exacta de cada dimensión, y `createdAt == request.time`.
3. **Inmutabilidad de Respuestas**: Ningún usuario ni administrador puede modificar (`update`) una respuesta enviada.
4. **Protección de Configuración del Taller**: Solo el administrador verificado puede crear o actualizar `/settings/workshop`. El documento público no contiene PII.

## 2. Dirty Dozen Payloads (Must Fail with PERMISSION_DENIED)

1. Unauthenticated `list` or `get` on `/responses`: denied (`!isAdmin()`).
2. Non-admin authenticated user `list` or `get` on `/responses`: denied (`email` not in admin allowlist and no `/admins/{uid}` doc).
3. Unverified email spoofing admin email with `email_verified: false`: denied (`email_verified == true` required).
4. Shadow field injection on create (`{ ...valid, isAdmin: true }`): denied (`keys().hasOnly(...)`).
5. Oversized `answers` array (21 items) or undersized (19 items): denied (`answers.size() == 20`).
6. Out-of-range answer value (`answers[0] = 5` or `-1` or `"3"`): denied (`is int && >= 0 && <= 3`).
7. Manipulated `subscales` mismatch (`exhaustion: 24` when answers 0..7 are all `0`): denied (exact sum check).
8. Forged past or future `createdAt` timestamp (`createdAt != request.time`): denied (`incoming().createdAt == request.time`).
9. Oversized or malicious `responseId` (`> 128` chars or spaces/slashes): denied (`isValidId(responseId)`).
10. Invalid `sessionCode` (`"../admin"` or `> 40` chars): denied (regex + size check).
11. Client `update` attempt on `/responses/{id}`: denied (`allow update: if false`).
12. Non-admin `create` or `update` on `/settings/workshop`: denied (`isAdmin()` required).
