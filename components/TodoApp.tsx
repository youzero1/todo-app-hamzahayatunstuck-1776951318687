'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Todo } from '@/types';
import { getSupabaseClient } from '@/lib/supabase';
import TodoItem from '@/components/TodoItem';

type FilterType = 'all' | 'active' | 'completed';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

export default function TodoApp() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [filter, setFilter] = useState<FilterType>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [useSupabase, setUseSupabase] = useState(false);

  const supabase = getSupabaseClient();

  const loadTodos = useCallback(async () => {
    setIsLoading(true);
    if (supabase) {
      const { data, error } = await supabase
        .from('todos')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) {
        setTodos(
          data.map((row: { id: string; text: string; completed: boolean; created_at: string }) => ({
            id: row.id,
            text: row.text,
            completed: row.completed,
            created_at: row.created_at,
          }))
        );
        setUseSupabase(true);
      } else {
        loadFromLocalStorage();
      }
    } else {
      loadFromLocalStorage();
    }
    setIsLoading(false);
  }, [supabase]);

  function loadFromLocalStorage() {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('todos');
      if (stored) {
        try {
          setTodos(JSON.parse(stored) as Todo[]);
        } catch {
          setTodos([]);
        }
      }
    }
  }

  function saveToLocalStorage(updatedTodos: Todo[]) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('todos', JSON.stringify(updatedTodos));
    }
  }

  useEffect(() => {
    loadTodos();
  }, [loadTodos]);

  async function addTodo() {
    const text = inputValue.trim();
    if (!text) return;

    const newTodo: Todo = {
      id: generateId(),
      text,
      completed: false,
      created_at: new Date().toISOString(),
    };

    if (useSupabase && supabase) {
      const { data, error } = await supabase
        .from('todos')
        .insert({ text: newTodo.text, completed: false })
        .select()
        .single();
      if (!error && data) {
        setTodos((prev) => [data as Todo, ...prev]);
      }
    } else {
      const updated = [newTodo, ...todos];
      setTodos(updated);
      saveToLocalStorage(updated);
    }

    setInputValue('');
  }

  async function toggleTodo(id: string) {
    const todo = todos.find((t) => t.id === id);
    if (!todo) return;

    const newCompleted = !todo.completed;

    if (useSupabase && supabase) {
      const { error } = await supabase
        .from('todos')
        .update({ completed: newCompleted })
        .eq('id', id);
      if (!error) {
        setTodos((prev) =>
          prev.map((t) => (t.id === id ? { ...t, completed: newCompleted } : t))
        );
      }
    } else {
      const updated = todos.map((t) =>
        t.id === id ? { ...t, completed: newCompleted } : t
      );
      setTodos(updated);
      saveToLocalStorage(updated);
    }
  }

  async function deleteTodo(id: string) {
    if (useSupabase && supabase) {
      const { error } = await supabase.from('todos').delete().eq('id', id);
      if (!error) {
        setTodos((prev) => prev.filter((t) => t.id !== id));
      }
    } else {
      const updated = todos.filter((t) => t.id !== id);
      setTodos(updated);
      saveToLocalStorage(updated);
    }
  }

  async function clearCompleted() {
    if (useSupabase && supabase) {
      const { error } = await supabase.from('todos').delete().eq('completed', true);
      if (!error) {
        setTodos((prev) => prev.filter((t) => !t.completed));
      }
    } else {
      const updated = todos.filter((t) => !t.completed);
      setTodos(updated);
      saveToLocalStorage(updated);
    }
  }

  const filteredTodos = todos.filter((todo) => {
    if (filter === 'active') return !todo.completed;
    if (filter === 'completed') return todo.completed;
    return true;
  });

  const activeCount = todos.filter((t) => !t.completed).length;
  const completedCount = todos.filter((t) => t.completed).length;

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      addTodo();
    }
  }

  const filterButtons: { label: string; value: FilterType }[] = [
    { label: 'All', value: 'all' },
    { label: 'Active', value: 'active' },
    { label: 'Completed', value: 'completed' },
  ];

  return (
    <div className="mx-auto min-h-screen max-w-lg px-4 py-12">
      {/* Header */}
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-gray-900">
          <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            Todo
          </span>{' '}
          App
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          {useSupabase ? 'Connected to Supabase' : 'Using local storage'}
        </p>
      </div>

      {/* Input */}
      <div className="mb-6 flex gap-2">
        <input
          type="text"
          value={inputValue}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="What needs to be done?"
          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm shadow-sm transition-shadow duration-200 placeholder:text-gray-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
        <button
          onClick={addTodo}
          disabled={!inputValue.trim()}
          className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:bg-indigo-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
        >
          Add
        </button>
      </div>

      {/* Filters */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
          {filterButtons.map((fb) => (
            <button
              key={fb.value}
              onClick={() => setFilter(fb.value)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all duration-200 ${
                filter === fb.value
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {fb.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs text-gray-500">
          <span>{activeCount} left</span>
          {completedCount > 0 && (
            <button
              onClick={clearCompleted}
              className="text-red-400 transition-colors hover:text-red-600"
            >
              Clear completed
            </button>
          )}
        </div>
      </div>

      {/* Todo List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-200 border-t-indigo-600" />
        </div>
      ) : filteredTodos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
            <svg
              className="h-8 w-8 text-gray-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
          </div>
          <p className="text-sm font-medium text-gray-500">
            {filter === 'all'
              ? 'No todos yet. Add one above!'
              : filter === 'active'
              ? 'No active todos.'
              : 'No completed todos.'}
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {filteredTodos.map((todo) => (
            <TodoItem key={todo.id} todo={todo} onToggle={toggleTodo} onDelete={deleteTodo} />
          ))}
        </ul>
      )}

      {/* Footer */}
      <div className="mt-12 text-center text-xs text-gray-400">
        <p>Press Enter to quickly add a todo</p>
      </div>
    </div>
  );
}
