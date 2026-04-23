-- Create the todos table
CREATE TABLE IF NOT EXISTS todos (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  text text NOT NULL,
  completed boolean DEFAULT false NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Enable Row Level Security
ALTER TABLE todos ENABLE ROW LEVEL SECURITY;

-- Allow anonymous users to read all todos
CREATE POLICY "anon_select_todos" ON todos
  FOR SELECT TO anon USING (true);

-- Allow anonymous users to insert todos
CREATE POLICY "anon_insert_todos" ON todos
  FOR INSERT TO anon WITH CHECK (true);

-- Allow anonymous users to update todos
CREATE POLICY "anon_update_todos" ON todos
  FOR UPDATE TO anon USING (true) WITH CHECK (true);

-- Allow anonymous users to delete todos
CREATE POLICY "anon_delete_todos" ON todos
  FOR DELETE TO anon USING (true);
