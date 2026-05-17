# Travel Booking Backend Revamp

Fresh Node.js backend starter using Express, Prisma, and MySQL.

## Setup

1. Copy `.env.example` to `.env`
2. Confirm `DATABASE_URL` points to your MySQL database
3. Run `npm install`
4. Run `npm run prisma:pull`
5. Run `npm run prisma:generate`
6. Run `npm run dev`

## Notes

- Your existing schema is named `travel`
- Prisma can introspect the existing tables with `prisma db pull`
- After introspection, Prisma will generate models based on the live database
- Some legacy MyISAM tables may not expose relations the same way as InnoDB tables, so a few relations may need manual cleanup in `prisma/schema.prisma`
- The current database includes `hotels.status` as `enum('0','1')`; Prisma does not handle those numeric enum labels well, so this project maps that field as a `String`
- Frontend amount semantics are documented in `docs/frontend-amount-guideline.md`
