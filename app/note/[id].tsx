import * as SQLite from 'expo-sqlite';
import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { TextInput } from "react-native-paper";

// Inisialisasi database SQLite
const db = SQLite.openDatabaseSync('todo.db');

// Warna tema aplikasi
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
};

// Tipe data untuk item dalam todo (belanjaan atau task item)
type TodoItem = {
  id: string;
  text: string;
  completed: number; // 0 = belum, 1 = selesai
  quantity?: string; // jumlah item (opsional)
  unit?: string; // satuan seperti kg, pcs, dll (opsional)
};

// Tipe data untuk todo utama
type Todo = {
  id: string;
  title: string;
  description: string;
  completed: number; // 0 = pending, 1 = selesai
  created_at: string;
  items: TodoItem[]; // daftar item dalam todo
};

export default function NoteDetailPage() {
  // Hook untuk navigasi dan routing
  const router = useRouter();
  const { id, edit } = useLocalSearchParams(); // ambil parameter dari URL
  
  // Pastikan id adalah string (bukan array)
  const noteId = Array.isArray(id) ? id[0] : id;
  const isEditMode = edit === 'true'; // cek apakah mode edit dari parameter
  
  // State untuk menyimpan data todo
  const [todo, setTodo] = useState<Todo | null>(null);
  const [isEditing, setIsEditing] = useState(isEditMode); // mode edit atau view
  const [editedTitle, setEditedTitle] = useState(''); // judul yang diedit
  const [editedDescription, setEditedDescription] = useState(''); // deskripsi yang diedit
  const [editedItems, setEditedItems] = useState<TodoItem[]>([]); // items yang diedit
  const [loading, setLoading] = useState(true); // status loading

  // useEffect: memuat data todo ketika komponen pertama kali dirender atau noteId berubah
  useEffect(() => {
    if (noteId) {
      loadTodo();
    }
  }, [noteId]);

  /**
   * Fungsi untuk memuat data todo dari database berdasarkan ID
   * Memuat data todo utama dan semua itemnya
   */
  const loadTodo = async () => {
    try {
      console.log("Loading todo with ID:", noteId);
      
      // Ambil data todo utama dari tabel todos
      const todoResult = await db.getAllAsync(
        "SELECT * FROM todos WHERE id = ?", 
        [noteId]
      );
      
      if (todoResult.length > 0) {
        const todoData = todoResult[0] as any;
        
        // Ambil semua item yang terkait dengan todo ini
        const itemsResult = await db.getAllAsync(
          "SELECT * FROM todo_items WHERE todo_id = ? ORDER BY created_at ASC",
          [noteId]
        );
        
        // Gabungkan data todo dengan item-itemnya
        const fullTodo = {
          id: todoData.id,
          title: todoData.title,
          description: todoData.description || '',
          completed: todoData.completed,
          created_at: todoData.created_at,
          items: itemsResult as TodoItem[]
        };
        
        // Update state dengan data yang sudah dimuat
        setTodo(fullTodo);
        setEditedTitle(todoData.title);
        setEditedDescription(todoData.description || '');
        setEditedItems(itemsResult as TodoItem[]);
      } else {
        Alert.alert("Error", "Todo tidak ditemukan");
        router.back(); // kembali ke halaman sebelumnya
      }
    } catch (error) {
      console.log("Error load todo:", error);
      Alert.alert("Error", "Gagal memuat todo");
    } finally {
      setLoading(false); // matikan loading indicator
    }
  };

  /**
   * Fungsi untuk menyimpan perubahan todo
   * Mengupdate judul, deskripsi, dan semua item
   */
  const updateTodo = async () => {
    if (!editedTitle.trim() || !todo) return;

    try {
      // Update data utama todo
      await db.runAsync(
        "UPDATE todos SET title = ?, description = ? WHERE id = ?",
        [editedTitle.trim(), editedDescription.trim(), noteId]
      );

      // Update setiap item satu per satu
      for (const item of editedItems) {
        await db.runAsync(
          "UPDATE todo_items SET text = ?, quantity = ?, unit = ? WHERE id = ?",
          [item.text, item.quantity || '', item.unit || '', item.id]
        );
      }

      // Update state dengan data terbaru
      setTodo(prev => prev ? {
        ...prev,
        title: editedTitle.trim(),
        description: editedDescription.trim(),
        items: editedItems
      } : null);
      
      setIsEditing(false); // keluar dari mode edit
      Alert.alert("Sukses", "Todo berhasil diupdate");
      
    } catch (error) {
      console.log("Error update todo:", error);
      Alert.alert("Error", "Gagal mengupdate todo");
    }
  };

  /**
   * Fungsi untuk menandai item sebagai selesai/belum
   * @param itemId - ID item yang akan diubah statusnya
   */
  const toggleItemComplete = async (itemId: string) => {
    try {
      const item = todo?.items.find(i => i.id === itemId);
      if (!item) return;

      // Toggle status: 1 jadi 0, 0 jadi 1
      const newStatus = item.completed === 1 ? 0 : 1;
      
      // Update di database
      await db.runAsync(
        "UPDATE todo_items SET completed = ? WHERE id = ?",
        [newStatus, itemId]
      );

      // Update state
      setTodo(prev => {
        if (!prev) return null;
        return {
          ...prev,
          items: prev.items.map(i =>
            i.id === itemId ? { ...i, completed: newStatus } : i
          )
        };
      });
    } catch (error) {
      console.log("Error toggle item:", error);
    }
  };

  /**
   * Fungsi untuk menghapus todo beserta semua itemnya
   * Menampilkan konfirmasi sebelum menghapus
   */
  const deleteTodo = async () => {
    Alert.alert(
      'Hapus Todo',
      'Yakin ingin menghapus todo ini?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          onPress: async () => {
            try {
              // Hapus todo (foreign key cascade akan menghapus item otomatis)
              await db.runAsync("DELETE FROM todos WHERE id = ?", [noteId]);
              router.back(); // kembali ke halaman daftar
            } catch (error) {
              console.log("Error delete todo:", error);
            }
          },
          style: 'destructive'
        }
      ]
    );
  };

  /**
   * Fungsi untuk menandai seluruh todo sebagai selesai/belum
   * Mempengaruhi status utama todo
   */
  const toggleTodoComplete = async () => {
    if (!todo) return;

    try {
      const newStatus = todo.completed === 1 ? 0 : 1;
      await db.runAsync(
        "UPDATE todos SET completed = ? WHERE id = ?",
        [newStatus, noteId]
      );
      setTodo(prev => prev ? { ...prev, completed: newStatus } : null);
    } catch (error) {
      console.log("Error toggle todo:", error);
    }
  };

  /**
   * Fungsi untuk mengupdate teks item saat mode edit
   * @param itemId - ID item yang diupdate
   * @param field - field yang diupdate (text, quantity, atau unit)
   * @param value - nilai baru
   */
  const updateItemText = (itemId: string, field: keyof TodoItem, value: string) => {
    setEditedItems(prev =>
      prev.map(i => i.id === itemId ? { ...i, [field]: value } : i)
    );
  };

  // Tampilkan loading indicator
  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <Text style={{ color: colors.primary }}>Loading...</Text>
      </View>
    );
  }

  // Tampilkan pesan jika todo tidak ditemukan
  if (!todo) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <Text style={{ color: colors.primary }}>Todo tidak ditemukan</Text>
        <TouchableOpacity 
          onPress={() => router.back()}
          style={{ marginTop: 16, padding: 12, backgroundColor: colors.primary, borderRadius: 8 }}
        >
          <Text style={{ color: 'white' }}>Kembali</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: colors.background }}>
        {/* Header dengan tombol navigasi dan aksi */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderBottomColor: colors.accent,
        }}>
          {/* Tombol kembali */}
          <TouchableOpacity onPress={() => router.back()} style={{ padding: 8 }}>
            <Ionicons name="arrow-back" size={24} color={colors.primary} />
          </TouchableOpacity>
          
          {/* Tombol aksi (berubah tergantung mode) */}
          <View style={{ flexDirection: 'row' }}>
            {!isEditing ? (
              // Mode View: tombol status, edit, dan hapus
              <>
                <TouchableOpacity 
                  onPress={toggleTodoComplete}
                  style={{ 
                    backgroundColor: todo.completed === 1 ? colors.completed : colors.pending,
                    paddingHorizontal: 16,
                    paddingVertical: 8,
                    borderRadius: 20,
                    marginRight: 8,
                  }}
                >
                  <Text style={{ 
                    color: todo.completed === 1 ? '#166534' : '#854d0e',
                    fontWeight: '600',
                  }}>
                    {todo.completed === 1 ? 'Selesai' : 'Pending'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  onPress={() => setIsEditing(true)} 
                  style={{ 
                    padding: 8,
                    backgroundColor: colors.accent,
                    borderRadius: 20,
                    marginRight: 8,
                  }}
                >
                  <Ionicons name="pencil" size={20} color={colors.primary} />
                </TouchableOpacity>
                <TouchableOpacity 
                  onPress={deleteTodo} 
                  style={{ 
                    padding: 8,
                    backgroundColor: '#fee2e2',
                    borderRadius: 20,
                  }}
                >
                  <Ionicons name="trash-outline" size={20} color={colors.delete} />
                </TouchableOpacity>
              </>
            ) : (
              // Mode Edit: tombol batal dan simpan
              <>
                <TouchableOpacity 
                  onPress={() => setIsEditing(false)} 
                  style={{ 
                    padding: 8,
                    backgroundColor: colors.accent,
                    borderRadius: 20,
                    marginRight: 8,
                  }}
                >
                  <Ionicons name="close" size={20} color={colors.textLight} />
                </TouchableOpacity>
                <TouchableOpacity 
                  onPress={updateTodo} 
                  style={{ 
                    padding: 8,
                    backgroundColor: colors.primary,
                    borderRadius: 20,
                  }}
                >
                  <Ionicons name="checkmark" size={20} color="white" />
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </SafeAreaView>

      {/* Content utama dengan scroll */}
      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20 }}
      >
        {isEditing ? (
          // ========== MODE EDIT ==========
          <View>
            {/* Input judul */}
            <TextInput
              value={editedTitle}
              onChangeText={setEditedTitle}
              placeholder="Judul"
              mode="outlined"
              style={{ 
                fontSize: 28,
                fontWeight: '700',
                backgroundColor: colors.surface,
                marginBottom: 16,
                color: colors.text,
              }}
              outlineColor={colors.accent}
              activeOutlineColor={colors.primary}
            />
            
            {/* Input deskripsi */}
            <TextInput
              value={editedDescription}
              onChangeText={setEditedDescription}
              placeholder="Deskripsi"
              mode="outlined"
              style={{ 
                fontSize: 16,
                backgroundColor: colors.surface,
                marginBottom: 24,
                color: colors.text,
              }}
              outlineColor={colors.accent}
              activeOutlineColor={colors.primary}
            />

            <Text style={{ 
              fontSize: 18, 
              fontWeight: '600',
              color: colors.text,
              marginBottom: 16,
            }}>
              Daftar Item
            </Text>

            {/* Daftar item yang bisa diedit */}
            {editedItems.map((item, index) => (
              <View 
                key={item.id}
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 12,
                  padding: 12,
                  marginBottom: 12,
                  borderWidth: 1,
                  borderColor: colors.accent,
                }}
              >
                <Text style={{ 
                  fontWeight: '600', 
                  color: colors.text,
                  marginBottom: 8,
                }}>
                  Item {index + 1}
                </Text>

                {/* Input nama item */}
                <TextInput
                  value={item.text}
                  onChangeText={(text) => updateItemText(item.id, 'text', text)}
                  placeholder="Nama item"
                  mode="outlined"
                  style={{ 
                    fontSize: 16,
                    backgroundColor: colors.surface,
                    marginBottom: 8,
                    color: colors.text,
                  }}
                  outlineColor={colors.accent}
                  activeOutlineColor={colors.primary}
                />

                {/* Input quantity dan unit dalam satu baris */}
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    value={item.quantity}
                    onChangeText={(qty) => updateItemText(item.id, 'quantity', qty)}
                    placeholder="Jumlah"
                    mode="outlined"
                    keyboardType="numeric"
                    style={{ 
                      flex: 1,
                      fontSize: 14,
                      backgroundColor: colors.surface,
                      color: colors.text,
                    }}
                    outlineColor={colors.accent}
                    activeOutlineColor={colors.primary}
                  />
                  <TextInput
                    value={item.unit}
                    onChangeText={(unit) => updateItemText(item.id, 'unit', unit)}
                    placeholder="Satuan"
                    mode="outlined"
                    style={{ 
                      flex: 1,
                      fontSize: 14,
                      backgroundColor: colors.surface,
                      color: colors.text,
                    }}
                    outlineColor={colors.accent}
                    activeOutlineColor={colors.primary}
                  />
                </View>
              </View>
            ))}
          </View>
        ) : (
          // ========== MODE VIEW ==========
          <View>
            {/* Judul todo (dengan coret jika selesai) */}
            <Text style={{ 
              fontSize: 32, 
              fontWeight: '700',
              color: todo.completed === 1 ? colors.textLight : colors.text,
              marginBottom: 8,
              textDecorationLine: todo.completed === 1 ? 'line-through' : 'none',
            }}>
              {todo.title}
            </Text>
            
            {/* Deskripsi (jika ada) */}
            {todo.description ? (
              <Text style={{ 
                fontSize: 16, 
                color: colors.textLight,
                marginBottom: 24,
              }}>
                {todo.description}
              </Text>
            ) : null}

            {/* Tanggal dibuat */}
            <Text style={{ 
              fontSize: 14, 
              color: colors.textLight,
              marginBottom: 24,
            }}>
              Dibuat {new Date(todo.created_at).toLocaleDateString('id-ID', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </Text>

            {/* Daftar item dengan checkbox */}
            {todo.items.length > 0 && (
              <View>
                <Text style={{ 
                  fontSize: 20, 
                  fontWeight: '600',
                  color: colors.text,
                  marginBottom: 16,
                }}>
                  Daftar Item ({todo.items.filter(i => i.completed === 1).length}/{todo.items.length})
                </Text>

                {/* Render setiap item */}
                {todo.items.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => toggleItemComplete(item.id)}
                    style={{ 
                      flexDirection: 'row', 
                      alignItems: 'center',
                      backgroundColor: colors.surface,
                      padding: 12,
                      borderRadius: 12,
                      marginBottom: 8,
                      borderWidth: 1,
                      borderColor: colors.accent,
                    }}
                  >
                    {/* Checkbox icon */}
                    <Ionicons 
                      name={item.completed === 1 ? "checkbox" : "square-outline"} 
                      size={24} 
                      color={item.completed === 1 ? colors.primary : colors.textLight}
                      style={{ marginRight: 12 }}
                    />
                    <View style={{ flex: 1 }}>
                      {/* Nama item (dengan coret jika selesai) */}
                      <Text style={{ 
                        fontSize: 16,
                        color: item.completed === 1 ? colors.textLight : colors.text,
                        textDecorationLine: item.completed === 1 ? 'line-through' : 'none',
                      }}>
                        {item.text}
                      </Text>
                      {/* Quantity dan unit (jika ada) */}
                      {item.quantity && (
                        <Text style={{ 
                          fontSize: 14, 
                          color: colors.primary,
                          marginTop: 2,
                        }}>
                          {item.quantity} {item.unit || ''}
                        </Text>
                      )}
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}