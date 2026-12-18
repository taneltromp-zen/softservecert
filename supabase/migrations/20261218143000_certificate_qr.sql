-- PNG of each saved certificate's QR code. The file name is the certificate
-- number plus its verification code, so it cannot be guessed from the number.
-- Public read: the image is what the paper certificate and the verify page show.
-- A technician can only upload a file that matches a certificate they own.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('certificate-qr', 'certificate-qr', true, 102400, array['image/png'])
on conflict (id) do nothing;

create policy "Anyone can read a certificate QR code"
  on storage.objects for select
  to public
  using (bucket_id = 'certificate-qr');

create policy "Technicians store a QR code for their own certificate"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'certificate-qr'
    and exists (
      select 1 from public.certificates c
      where c.owner_id = (select auth.uid())
        and (c.number || '-' || c.code || '.png') = name
    )
  );
