-- Permite subir INE, contratos, deslindes, PDF, fotos de celular (HEIC) y Word.
-- SQL Editor → Run

update storage.buckets
set
  public = false,
  file_size_limit = 20971520,
  allowed_mime_types = null
where id = 'archivos';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('archivos', 'archivos', false, 20971520, null)
on conflict (id) do update set
  public = false,
  file_size_limit = 20971520,
  allowed_mime_types = null;

drop policy if exists archivos_read on storage.objects;
create policy archivos_read on storage.objects
  for select to authenticated
  using (bucket_id = 'archivos');

drop policy if exists archivos_write on storage.objects;
create policy archivos_write on storage.objects
  for insert to authenticated
  with check (bucket_id = 'archivos');

drop policy if exists archivos_update on storage.objects;
create policy archivos_update on storage.objects
  for update to authenticated
  using (bucket_id = 'archivos')
  with check (bucket_id = 'archivos');

drop policy if exists archivos_delete on storage.objects;
create policy archivos_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'archivos');

notify pgrst, 'reload schema';
