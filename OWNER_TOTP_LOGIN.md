# Owner TOTP Login

Tookepa supports an optional SMS-free login path for the configured owner account. All other phone numbers continue to use the existing SMS OTP flow.

## Server configuration

Set these variables only in the backend runtime environment (for local development, the ignored `apps/backend/.env`; for deployment, the server's secret environment configuration):

- `OWNER_LOGIN_PHONE`: the owner's existing Tookepa account phone number, in the same canonical format used by login (for example, the Iranian `09xxxxxxxxx` format).
- `OWNER_TOTP_SECRET`: a random Base32 secret with at least 128 bits of entropy.

Do not put either value in source control, frontend environment variables, logs, screenshots, or chat messages. If the owner phone is configured but the TOTP secret is missing, the backend fails closed and does not fall back to SMS for that number.

The owner account must already exist in the User table. This flow deliberately does not create an account or grant first-login credit.

## Generate a secret on Windows

Run this in PowerShell from a machine with Node.js. It prints a random 160-bit Base32 secret; copy it directly into the backend's private environment configuration:

```powershell
node -e "const c=require('crypto');const a='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';const b=c.randomBytes(20);let bits=[...b].map(x=>x.toString(2).padStart(8,'0')).join('');let out='';for(let i=0;i<bits.length;i+=5)out+=a[parseInt(bits.slice(i,i+5).padEnd(5,'0'),2)];console.log(out)"
```

Add the same secret to an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password, or another RFC 6238-compatible app) as a time-based entry with:

- Algorithm: SHA-1
- Digits: 6
- Period: 30 seconds

Keep the secret private. Do not send it to the frontend or expose it through an enrollment endpoint.

## Login behavior

1. The login page submits the phone number to `POST /auth/request-otp`.
2. For the configured owner phone, the backend returns `{ sent: false, method: "totp" }` and sends no SMS.
3. For every other phone, the existing SMS provider is used and the backend returns `{ sent: true, method: "sms" }`.
4. The owner submits the current authenticator code to the existing `POST /auth/verify-otp` endpoint.
5. The backend checks RFC 6238 TOTP with a one-step clock-drift window, applies a persistent five-failure/15-minute lockout using the existing OTP rate-limit record, and persists a consumed time-step marker in the existing OTP challenge table to prevent replay across instances and restarts.

No Prisma schema, migration, or database change is required. Existing SMS OTP behavior remains the default for all non-owner numbers.

## Operational notes

- Synchronize the server clock with NTP; TOTP depends on accurate time.
- Back up the TOTP secret securely. If it is lost, owner login through this path cannot succeed until the secret is rotated in the server environment and authenticator app.
- Do not use the same secret for multiple accounts.
