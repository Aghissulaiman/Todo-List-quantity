import * as SQLite from 'expo-sqlite';
import React, { useState, useRef } from "react";
import { ScrollView, View, TouchableOpacity, Text, KeyboardAvoidingView, Platform, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { TextInput } from "react-native-paper";

const db = SQLite.openDatabaseSync('todo.db');

const colors = {
  background: '#f0f9ff',
  surface: '#ffffff',
  primary: '#0284c7',
  accent: '#bae6fd',
  text: '#0c4a6e',
  textLight: '#64748b',
  delete: '#ef4444',
  success: '#10b981',
  warning: '#f59e0b',
  draft: '#94a3b8',
};

type ItemInput = {
  id: string;
  text: string;
  quantity: string;
  unit: string;
  completed: boolean;
  isDraft?: boolean;
  completedAt?: number;
};

export default function CreateTodoPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [items, setItems] = useState<ItemInput[]>([
    { 
      id: Date.now().toString(), 
      text: '', 
      quantity: '', 
      unit: '', 
      completed: false,
      isDraft: false, // Item pertama bukan draft
    }
  ]);
  const [isSaving, setIsSaving] = useState(false);

  const addItem = () => {
    // Item baru muncul di PALING ATAS sebagai DRAFT
    const newItem: ItemInput = {
      id: Date.now().toString() + Math.random(),
      text: '',
      quantity: '',
      unit: '',
      completed: false,
      isDraft: true,
    };

    setItems([newItem, ...items]);
  };

  const completeItem = (id: string) => {
    const itemToComplete = items.find(item => item.id === id);
    if (!itemToComplete) return;

    // Validasi: item harus punya text
    if (!itemToComplete.text.trim()) {
      Alert.alert("Peringatan", "Nama item tidak boleh kosong");
      return;
    }

    // Tandai item sebagai selesai dan hapus status draft
    const completedItem = { 
      ...itemToComplete, 
      completed: true, 
      isDraft: false,
      completedAt: Date.now()
    };
    
    const otherItems = items.filter(item => item.id !== id);
    
    // Pisahkan item yang sudah selesai dan belum selesai
    const incompleteItems = otherItems.filter(item => !item.completed);
    const completeItems = otherItems.filter(item => item.completed);
    
    // Urutkan item yang sudah selesai berdasarkan waktu (lama di atas, baru di bawah)
    const sortedCompleteItems = [...completeItems, completedItem].sort((a, b) => {
      if (a.completedAt && b.completedAt) {
        return a.completedAt - b.completedAt;
      }
      return 0;
    });

    // Gabungkan: incomplete items di atas, complete items di bawah
    const reorderedItems = [
      ...incompleteItems,
      ...sortedCompleteItems
    ];

    setItems(reorderedItems);
  };

  const removeItem = (id: string) => {
    if (items.length <= 1) {
      Alert.alert("Info", "Minimal harus ada 1 item");
      return;
    }

    setItems(items.filter(item => item.id !== id));
  };

  const updateItem = (id: string, field: keyof ItemInput, value: string) => {
    setItems(items.map(item => 
      item.id === id ? { ...item, [field]: value } : item
    ));
  };

  const createTodo = async () => {
    if (!title.trim()) {
      Alert.alert("Peringatan", "Judul tidak boleh kosong");
      return;
    }

    // Cek apakah ada item draft yang belum diisi
    const hasDraftItem = items.some(item => item.isDraft);
    if (hasDraftItem) {
      Alert.alert(
        "Item Draft Belum Selesai", 
        "Selesaikan item draft terlebih dahulu dengan menekan tombol ✓"
      );
      return;
    }

    // Cek apakah ada item yang belum diisi namanya
    const hasEmptyItem = items.some(item => !item.text.trim());
    if (hasEmptyItem) {
      Alert.alert("Peringatan", "Isi nama semua item terlebih dahulu");
      return;
    }

    if (isSaving) return;
    
    setIsSaving(true);

    const todoId = Date.now().toString() + Math.random().toString(36).substring(2, 7);
    
    try {
      console.log("1. Menyimpan todo dengan ID:", todoId);
      console.log("2. Title:", title.trim());
      console.log("3. Description:", description.trim());
      
      // Insert todo utama
      const insertResult = await db.runAsync(
        "INSERT INTO todos (id, title, description, completed, created_at) VALUES (?, ?, ?, ?, datetime('now'))",
        [todoId, title.trim(), description.trim(), 0]
      );
      
      console.log("4. Todo utama tersimpan:", insertResult);

      // Insert items
      let itemsSaved = 0;
      for (const item of items) {
        if (item.text.trim()) {
          const itemId = Date.now().toString() + Math.random().toString(36).substring(2, 7);
          console.log(`5. Menyimpan item ${itemsSaved + 1}:`, item.text);
          
          const insertItemResult = await db.runAsync(
            "INSERT INTO todo_items (id, todo_id, text, quantity, unit, completed) VALUES (?, ?, ?, ?, ?, ?)",
            [itemId, todoId, item.text.trim(), item.quantity || '', item.unit || '', item.completed ? 1 : 0]
          );
          
          console.log(`6. Item ${itemsSaved + 1} tersimpan:`, insertItemResult);
          itemsSaved++;
        }
      }
      
      console.log(`7. Total ${itemsSaved} item tersimpan`);
      
      Alert.alert("Sukses", "Todo berhasil disimpan");
      router.back();
      
    } catch (error) {
      console.log("ERROR DETAIL:", error);
      
      let errorMessage = "Gagal menyimpan todo";
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      Alert.alert("Error", errorMessage);
      setIsSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
    >
      <SafeAreaView edges={['top']} style={{ backgroundColor: colors.background, flex: 1 }}>
        {/* Header */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderBottomColor: colors.accent,
          backgroundColor: colors.background,
        }}>
          <TouchableOpacity onPress={() => router.back()} style={{ padding: 8 }}>
            <Ionicons name="close" size={24} color={colors.primary} />
          </TouchableOpacity>
          
          <TouchableOpacity 
            onPress={createTodo}
            disabled={isSaving}
            style={{ 
              padding: 8,
              backgroundColor: isSaving ? colors.textLight : colors.primary,
              borderRadius: 20,
              paddingHorizontal: 16,
            }}
          >
            <Text style={{ color: 'white', fontWeight: '600' }}>
              {isSaving ? 'Menyimpan...' : 'Simpan'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        <ScrollView 
          style={{ flex: 1 }} 
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Title */}
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Judul Todo"
            mode="outlined"
            style={{ 
              fontSize: 24,
              fontWeight: '700',
              backgroundColor: colors.surface,
              marginBottom: 16,
              color: colors.text,
            }}
            outlineColor={colors.accent}
            activeOutlineColor={colors.primary}
            autoFocus
            editable={!isSaving}
          />

          {/* Description */}
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Deskripsi (opsional)"
            mode="outlined"
            style={{ 
              fontSize: 16,
              backgroundColor: colors.surface,
              marginBottom: 24,
              color: colors.text,
            }}
            outlineColor={colors.accent}
            activeOutlineColor={colors.primary}
            editable={!isSaving}
          />

          {/* Items Section */}
          <View style={{ marginBottom: 20 }}>
            <View style={{ 
              flexDirection: 'row', 
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 16,
            }}>
              <Text style={{ 
                fontSize: 18, 
                fontWeight: '600',
                color: colors.text 
              }}>
                Daftar Item
              </Text>
              <TouchableOpacity
                onPress={addItem}
                disabled={isSaving}
                style={{
                  backgroundColor: isSaving ? colors.textLight : colors.primary,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 20,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <Ionicons name="add" size={18} color="white" />
                <Text style={{ color: 'white', marginLeft: 4 }}>Tambah Item</Text>
              </TouchableOpacity>
            </View>

            {/* Item List */}
            {items.map((item, index) => (
              <View 
                key={item.id}
                style={{
                  backgroundColor: item.isDraft 
                    ? colors.draft + '20' 
                    : item.completed 
                      ? colors.success + '10' 
                      : colors.surface,
                  borderRadius: 12,
                  padding: 12,
                  marginBottom: 12,
                  borderWidth: 1,
                  borderColor: item.isDraft 
                    ? colors.draft 
                    : item.completed 
                      ? colors.success 
                      : colors.accent,
                  borderStyle: item.isDraft ? 'dashed' : 'solid',
                }}
              >
                <View style={{ 
                  flexDirection: 'row', 
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 8,
                }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{
                      backgroundColor: item.isDraft 
                        ? colors.draft 
                        : item.completed 
                          ? colors.success 
                          : colors.primary,
                      width: 24,
                      height: 24,
                      borderRadius: 12,
                      justifyContent: 'center',
                      alignItems: 'center',
                      marginRight: 8,
                    }}>
                      <Text style={{ color: 'white', fontWeight: 'bold' }}>
                        {index + 1}
                      </Text>
                    </View>
                    <Text style={{ 
                      fontWeight: '600', 
                      color: item.isDraft 
                        ? colors.draft 
                        : item.completed 
                          ? colors.success 
                          : colors.text,
                    }}>
                      {item.isDraft && ' Draft • '}
                      Item {index + 1}
                      {item.completed && ' ✓ Selesai'}
                    </Text>
                  </View>
                  
                  <View style={{ flexDirection: 'row' }}>
                    {/* Tombol Selesai untuk item draft atau item belum selesai */}
                    {!item.completed && (
                      <TouchableOpacity 
                        onPress={() => completeItem(item.id)} 
                        style={{ marginRight: 8 }}
                        disabled={isSaving}
                      >
                        <Ionicons name="checkmark-circle" size={24} color={colors.success} />
                      </TouchableOpacity>
                    )}
                    
                    {/* Tombol Hapus */}
                    {items.length > 1 && (
                      <TouchableOpacity onPress={() => removeItem(item.id)} disabled={isSaving}>
                        <Ionicons name="close-circle" size={24} color={colors.delete} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                {/* Nama Item */}
                <TextInput
                  value={item.text}
                  onChangeText={(text) => updateItem(item.id, 'text', text)}
                  placeholder="Nama item"
                  mode="outlined"
                  style={{ 
                    fontSize: 16,
                    backgroundColor: colors.surface,
                    marginBottom: 8,
                    color: item.completed ? colors.success : colors.text,
                  }}
                  outlineColor={item.completed ? colors.success : colors.accent}
                  activeOutlineColor={colors.primary}
                  editable={!isSaving}
                />

                {/* Quantity dan Unit */}
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    value={item.quantity}
                    onChangeText={(qty) => updateItem(item.id, 'quantity', qty)}
                    placeholder="Jumlah"
                    mode="outlined"
                    keyboardType="numeric"
                    style={{ 
                      flex: 1,
                      fontSize: 14,
                      backgroundColor: colors.surface,
                      color: item.completed ? colors.success : colors.text,
                    }}
                    outlineColor={item.completed ? colors.success : colors.accent}
                    activeOutlineColor={colors.primary}
                    editable={!isSaving}
                  />
                  <TextInput
                    value={item.unit}
                    onChangeText={(unit) => updateItem(item.id, 'unit', unit)}
                    placeholder="Satuan"
                    mode="outlined"
                    style={{ 
                      flex: 1,
                      fontSize: 14,
                      backgroundColor: colors.surface,
                      color: item.completed ? colors.success : colors.text,
                    }}
                    outlineColor={item.completed ? colors.success : colors.accent}
                    activeOutlineColor={colors.primary}
                    editable={!isSaving}
                  />
                </View>

                {/* Info untuk item draft */}
                {item.isDraft && (
                  <Text style={{
                    fontSize: 12,
                    color: colors.draft,
                    marginTop: 8,
                    fontStyle: 'italic',
                  }}>
                    Item draft - isi dan tekan ✓ untuk menyelesaikan
                  </Text>
                )}
              </View>
            ))}

            {/* Info jika ada draft */}
            {items.some(i => i.isDraft) && (
              <View style={{
                backgroundColor: colors.warning + '20',
                padding: 12,
                borderRadius: 8,
                marginTop: 8,
                borderWidth: 1,
                borderColor: colors.warning,
              }}>
                <Text style={{ color: colors.warning, textAlign: 'center' }}>
                  Selesaikan semua item draft sebelum menyimpan
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}