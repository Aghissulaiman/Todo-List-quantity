import * as SQLite from 'expo-sqlite';
import React, { useEffect, useState, useCallback } from "react";
import { ScrollView, Text, View, Alert, TouchableOpacity, StatusBar, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { 
  FadeInDown, 
  FadeOutUp,
  Layout 
} from 'react-native-reanimated';

// Buka database
const db = SQLite.openDatabaseSync('todo.db');

// Type untuk Item dalam Todo
type TodoItem = {
  id: string;
  text: string;
  completed: number;
  quantity?: string;
  unit?: string;
};

// Type untuk Todo utama
type Todo = {
  id: string;
  title: string;
  description: string;
  completed: number;
  created_at: string;
  items: TodoItem[];
};

// Warna tema
const colors = {
  background: '#f0f9ff',
  surface: '#ffffff',
  primary: '#0284c7',
  secondary: '#38bdf8',
  accent: '#bae6fd',
  text: '#0c4a6e',
  textLight: '#64748b',
  pending: '#fde047',
  completed: '#86efac',
  delete: '#ef4444',
  warning: '#f97316',
};

export default function HomePage() {
  const router = useRouter();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'semua' | 'pending' | 'selesai'>('semua');

  // Load data setiap kali halaman mendapatkan fokus
  useFocusEffect(
    useCallback(() => {
      console.log("Halaman mendapatkan fokus, reload data...");
      loadTodos();
    }, [])
  );

  useEffect(() => {
    initDatabase();
  }, []);

  const initDatabase = async () => {
    try {
      console.log("Inisialisasi database...");
      
      // Buat todos table jika belum ada
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS todos (
          id TEXT PRIMARY KEY NOT NULL,
          title TEXT NOT NULL,
          description TEXT,
          completed INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Buat todo_items table jika belum ada
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS todo_items (
          id TEXT PRIMARY KEY NOT NULL,
          todo_id TEXT NOT NULL,
          text TEXT NOT NULL,
          quantity TEXT,
          unit TEXT,
          completed INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (todo_id) REFERENCES todos (id) ON DELETE CASCADE
        );
      `);

      console.log("Database siap");
      await loadTodos();
    } catch (error) {
      console.log("Error init database:", error);
      Alert.alert("Error", "Gagal inisialisasi database");
    } finally {
      setLoading(false);
    }
  };

  const loadTodos = async () => {
    try {
      console.log("Loading todos...");
      
      // Load semua todos
      const todosResult = await db.getAllAsync(
        "SELECT * FROM todos ORDER BY created_at DESC"
      );
      
      const todosWithItems: Todo[] = [];
      
      // Load items untuk setiap todo
      for (const todo of todosResult as any[]) {
        const itemsResult = await db.getAllAsync(
          "SELECT * FROM todo_items WHERE todo_id = ? ORDER BY created_at ASC",
          [todo.id]
        );
        
        todosWithItems.push({
          id: todo.id,
          title: todo.title,
          description: todo.description || '',
          completed: todo.completed,
          created_at: todo.created_at,
          items: itemsResult as TodoItem[]
        });
      }
      
      setTodos(todosWithItems);
      
    } catch (error) {
      console.log("Error load todos:", error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTodos();
    setRefreshing(false);
  };

  const deleteTodo = async (id: string) => {
    try {
      await db.runAsync("DELETE FROM todos WHERE id = ?", [id]);
      setTodos(prev => prev.filter(todo => todo.id !== id));
    } catch (error) {
      console.log("Error delete todo:", error);
      Alert.alert("Error", "Gagal menghapus todo");
    }
  };

  // POPUP KONFIRMASI SEBELUM MENANDAI SELESAI
  const confirmToggleComplete = (todo: Todo) => {
    const newStatus = todo.completed === 1 ? 0 : 1;
    const action = newStatus === 1 ? 'menyelesaikan' : 'membatalkan';
    
    Alert.alert(
      newStatus === 1 ? 'Selesaikan Todo?' : 'Batalkan Todo?',
      `Apakah Anda yakin ingin ${action} "${todo.title}"?`,
      [
        { text: 'Batal', style: 'cancel' },
        { 
          text: newStatus === 1 ? 'Ya, Selesaikan' : 'Ya, Batalkan', 
          onPress: () => toggleTodoComplete(todo.id, newStatus),
          style: newStatus === 1 ? 'default' : 'destructive'
        }
      ]
    );
  };

  const toggleTodoComplete = async (id: string, newStatus: number) => {
    try {
      await db.runAsync(
        "UPDATE todos SET completed = ? WHERE id = ?",
        [newStatus, id]
      );

      setTodos(prev =>
        prev.map(t =>
          t.id === id ? { ...t, completed: newStatus } : t
        )
      );
    } catch (error) {
      console.log("Error toggle todo:", error);
    }
  };

  const toggleItemComplete = async (todoId: string, itemId: string) => {
    try {
      const todo = todos.find(t => t.id === todoId);
      if (!todo) return;

      const item = todo.items.find(i => i.id === itemId);
      if (!item) return;

      const newStatus = item.completed === 1 ? 0 : 1;
      
      await db.runAsync(
        "UPDATE todo_items SET completed = ? WHERE id = ?",
        [newStatus, itemId]
      );

      setTodos(prev =>
        prev.map(t => {
          if (t.id === todoId) {
            return {
              ...t,
              items: t.items.map(i =>
                i.id === itemId ? { ...i, completed: newStatus } : i
              )
            };
          }
          return t;
        })
      );
    } catch (error) {
      console.log("Error toggle item:", error);
    }
  };

  const confirmDelete = (id: string, title: string) => {
    Alert.alert(
      'Hapus Todo',
      `Apakah Anda yakin ingin menghapus "${title}"?`,
      [
        { text: 'Batal', style: 'cancel' },
        { text: 'Hapus', onPress: () => deleteTodo(id), style: 'destructive' }
      ]
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return 'Hari ini';
    if (days === 1) return 'Kemarin';
    if (days < 7) return `${days} hari lalu`;
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  };

  const getItemProgress = (items: TodoItem[]) => {
    const total = items.length;
    const completed = items.filter(i => i.completed === 1).length;
    return { total, completed };
  };

  // FILTER TODOS BERDASARKAN TAB AKTIF
  const getFilteredTodos = () => {
    if (activeTab === 'pending') {
      return todos.filter(t => t.completed === 0);
    } else if (activeTab === 'selesai') {
      return todos.filter(t => t.completed === 1);
    }
    return todos;
  };

  const filteredTodos = getFilteredTodos();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <Text style={{ fontSize: 18, color: colors.primary }}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      
      {/* Header */}
      <SafeAreaView edges={['top']} style={{ backgroundColor: colors.background }}>
        <View style={{ 
          paddingHorizontal: 24, 
          paddingVertical: 20,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <View>
            <Text style={{ 
              fontSize: 32, 
              fontWeight: '700',
              color: colors.text,
              letterSpacing: -0.5,
            }}>
              TodoList
            </Text>
            <Text style={{ 
              fontSize: 14, 
              color: colors.textLight,
              marginTop: 4,
            }}>
              {todos.length} todo • {todos.filter(t => t.completed === 1).length} selesai
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push('./create')}
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: colors.primary,
              justifyContent: 'center',
              alignItems: 'center',
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 5,
            }}
          >
            <Ionicons name="add" size={32} color="white" />
          </TouchableOpacity>
        </View>

        {/* TAB FILTER */}
        <View style={{ 
          flexDirection: 'row', 
          paddingHorizontal: 20, 
          marginBottom: 16,
          gap: 8 
        }}>
          <TouchableOpacity
            onPress={() => setActiveTab('semua')}
            style={{
              flex: 1,
              paddingVertical: 10,
              borderRadius: 30,
              backgroundColor: activeTab === 'semua' ? colors.primary : colors.surface,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: activeTab === 'semua' ? colors.primary : colors.accent,
            }}
          >
            <Text style={{
              fontWeight: '600',
              color: activeTab === 'semua' ? 'white' : colors.text,
            }}>
              Semua ({todos.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('pending')}
            style={{
              flex: 1,
              paddingVertical: 10,
              borderRadius: 30,
              backgroundColor: activeTab === 'pending' ? colors.pending : colors.surface,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: activeTab === 'pending' ? colors.pending : colors.accent,
            }}
          >
            <Text style={{
              fontWeight: '600',
              color: activeTab === 'pending' ? '#854d0e' : colors.text,
            }}>
              Pending ({todos.filter(t => t.completed === 0).length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('selesai')}
            style={{
              flex: 1,
              paddingVertical: 10,
              borderRadius: 30,
              backgroundColor: activeTab === 'selesai' ? colors.completed : colors.surface,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: activeTab === 'selesai' ? colors.completed : colors.accent,
            }}
          >
            <Text style={{
              fontWeight: '600',
              color: activeTab === 'selesai' ? '#166534' : colors.text,
            }}>
              Selesai ({todos.filter(t => t.completed === 1).length})
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {/* Todo List */}
      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20, paddingTop: 0 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {filteredTodos.length === 0 ? (
          <View style={{ 
            flex: 1, 
            justifyContent: 'center', 
            alignItems: 'center', 
            paddingVertical: 80,
          }}>
            <Ionicons 
              name={activeTab === 'selesai' ? "checkmark-done-circle-outline" : "checkbox-outline"} 
              size={64} 
              color={colors.accent} 
            />
            <Text style={{ 
              fontSize: 18, 
              color: colors.textLight,
              textAlign: 'center',
              marginTop: 16,
            }}>
              {activeTab === 'semua' && 'Belum ada todo. Yuk buat yang baru!'}
              {activeTab === 'pending' && 'Tidak ada todo pending'}
              {activeTab === 'selesai' && 'Belum ada todo yang selesai'}
            </Text>
          </View>
        ) : (
          filteredTodos.map((todo, index) => {
            const progress = getItemProgress(todo.items);
            const isCompleted = todo.completed === 1;
            
            return (
              <Animated.View
                key={todo.id}
                entering={FadeInDown.delay(index * 50)}
                exiting={FadeOutUp}
                layout={Layout.springify()}
              >
                <TouchableOpacity
                  onPress={() => router.push(`./note/${todo.id}`)}
                  activeOpacity={0.7}
                >
                  <View style={{
                    backgroundColor: colors.surface,
                    borderRadius: 24,
                    marginBottom: 12,
                    padding: 16,
                    shadowColor: colors.primary,
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.1,
                    shadowRadius: 8,
                    elevation: 3,
                    borderWidth: 1,
                    borderColor: colors.accent,
                    opacity: isCompleted ? 0.8 : 1,
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                      {/* Custom Checkbox untuk Todo utama - PAKAI POPUP */}
                      <TouchableOpacity 
                        onPress={(e) => {
                          e.stopPropagation();
                          confirmToggleComplete(todo); // PAKAI POPUP KONFIRMASI
                        }}
                        style={{ marginRight: 12, marginTop: 2 }}
                      >
                        <View style={{
                          width: 24,
                          height: 24,
                          borderRadius: 12,
                          borderWidth: 2,
                          borderColor: isCompleted ? colors.primary : colors.secondary,
                          backgroundColor: isCompleted ? colors.primary : 'transparent',
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}>
                          {isCompleted && (
                            <Ionicons name="checkmark" size={18} color="white" />
                          )}
                        </View>
                      </TouchableOpacity>

                      {/* Content */}
                      <View style={{ flex: 1 }}>
                        <View style={{ 
                          flexDirection: 'row', 
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}>
                          <Text style={{
                            fontSize: 18,
                            fontWeight: '600',
                            color: isCompleted ? colors.textLight : colors.text,
                            textDecorationLine: isCompleted ? 'line-through' : 'none',
                            flex: 1,
                          }}>
                            {todo.title}
                          </Text>
                          <View style={{ flexDirection: 'row' }}>
                            <TouchableOpacity
                              onPress={(e) => {
                                e.stopPropagation();
                                router.push(`./note/${todo.id}?edit=true`);
                              }}
                              style={{ padding: 8 }}
                            >
                              <Ionicons name="pencil" size={18} color={colors.primary} />
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={(e) => {
                                e.stopPropagation();
                                confirmDelete(todo.id, todo.title);
                              }}
                              style={{ padding: 8 }}
                            >
                              <Ionicons name="trash-outline" size={18} color={colors.delete} />
                            </TouchableOpacity>
                          </View>
                        </View>

                        {/* Deskripsi */}
                        {todo.description ? (
                          <Text 
                            numberOfLines={1} 
                            style={{ 
                              color: colors.textLight,
                              marginTop: 4,
                              fontSize: 14,
                            }}
                          >
                            {todo.description}
                          </Text>
                        ) : null}

                        {/* Items Preview */}
                        {todo.items.length > 0 && (
                          <View style={{ marginTop: 12 }}>
                            {/* Progress Bar */}
                            <View style={{ 
                              flexDirection: 'row', 
                              alignItems: 'center',
                              marginBottom: 8,
                            }}>
                              <View style={{ 
                                flex: 1,
                                height: 4,
                                backgroundColor: colors.accent,
                                borderRadius: 2,
                                marginRight: 8,
                              }}>
                                <View style={{
                                  width: `${(progress.completed / progress.total) * 100}%`,
                                  height: 4,
                                  backgroundColor: colors.primary,
                                  borderRadius: 2,
                                }} />
                              </View>
                              <Text style={{ 
                                fontSize: 12, 
                                color: colors.textLight 
                              }}>
                                {progress.completed}/{progress.total}
                              </Text>
                            </View>

                            {/* Preview 2 items pertama */}
                            {todo.items.slice(0, 2).map((item) => (
                              <TouchableOpacity
                                key={item.id}
                                onPress={(e) => {
                                  e.stopPropagation();
                                  toggleItemComplete(todo.id, item.id);
                                }}
                                style={{ 
                                  flexDirection: 'row', 
                                  alignItems: 'center',
                                  marginBottom: 4,
                                }}
                              >
                                <Ionicons 
                                  name={item.completed === 1 ? "checkbox" : "square-outline"} 
                                  size={18} 
                                  color={item.completed === 1 ? colors.primary : colors.textLight}
                                  style={{ marginRight: 8 }}
                                />
                                <Text style={{ 
                                  fontSize: 14,
                                  color: item.completed === 1 ? colors.textLight : colors.text,
                                  textDecorationLine: item.completed === 1 ? 'line-through' : 'none',
                                  flex: 1,
                                }}>
                                  {item.text}
                                  {item.quantity && ` (${item.quantity} ${item.unit || ''})`}
                                </Text>
                              </TouchableOpacity>
                            ))}
                            
                            {todo.items.length > 2 && (
                              <Text style={{ 
                                fontSize: 12, 
                                color: colors.primary,
                                marginTop: 4,
                              }}>
                                +{todo.items.length - 2} item lagi
                              </Text>
                            )}
                          </View>
                        )}

                        {/* Footer */}
                        <View style={{ 
                          flexDirection: 'row', 
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginTop: 12,
                        }}>
                          <View style={{
                            backgroundColor: isCompleted ? colors.completed : colors.pending,
                            paddingHorizontal: 12,
                            paddingVertical: 4,
                            borderRadius: 20,
                          }}>
                            <Text style={{
                              fontSize: 11,
                              fontWeight: '600',
                              color: isCompleted ? '#166534' : '#854d0e',
                            }}>
                              {isCompleted ? '✓ Selesai' : '⋯ Pending'}
                            </Text>
                          </View>
                          <Text style={{ 
                            fontSize: 12, 
                            color: colors.textLight,
                          }}>
                            {formatDate(todo.created_at)}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              </Animated.View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}