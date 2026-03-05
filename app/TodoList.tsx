// import * as SQLite from 'expo-sqlite';
// import React, { useEffect, useState } from "react";
// import { ScrollView, Text, View, Alert, TouchableOpacity } from "react-native";
// import {
//   Appbar,
//   Button,
//   Dialog,
//   Portal,
//   TextInput,
//   ActivityIndicator,
//   Provider as PaperProvider,
//   MD3LightTheme as DefaultTheme,
//   IconButton,
//   Chip,
//   Divider,
// } from "react-native-paper";
// import { SafeAreaView } from "react-native-safe-area-context";
// import Animated, { 
//   FadeInDown, 
//   FadeOutUp,
//   Layout 
// } from 'react-native-reanimated';

// // Buka database
// const db = SQLite.openDatabaseSync('notes.db');

// type Note = {
//   id: string;
//   title: string;
//   content: string;
//   completed: number;
//   created_at: string;
// };

// // Theme kustom
// const theme = {
//   ...DefaultTheme,
//   colors: {
//     ...DefaultTheme.colors,
//     primary: '#6366f1', // Indigo
//     secondary: '#8b5cf6', // Purple
//     tertiary: '#ec4899', // Pink
//     background: '#f9fafb',
//     surface: '#ffffff',
//     error: '#ef4444',
//   },
// };

// export default function NotesApp() {
//   const [notes, setNotes] = useState<Note[]>([]);
//   const [inputTitle, setInputTitle] = useState("");
//   const [inputContent, setInputContent] = useState("");
//   const [loading, setLoading] = useState(true);

//   // Dialog states
//   const [addDialogVisible, setAddDialogVisible] = useState(false);
//   const [editDialogVisible, setEditDialogVisible] = useState(false);
//   const [viewDialogVisible, setViewDialogVisible] = useState(false);
  
//   // Selected note
//   const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  
//   // Filter state
//   const [filter, setFilter] = useState<'all' | 'completed' | 'pending'>('all');

//   useEffect(() => {
//     initDatabase();
//   }, []);

//   const initDatabase = async () => {
//     try {
//       await db.execAsync(`
//         CREATE TABLE IF NOT EXISTS notes (
//           id TEXT PRIMARY KEY NOT NULL,
//           title TEXT NOT NULL,
//           content TEXT,
//           completed INTEGER DEFAULT 0,
//           created_at DATETIME DEFAULT CURRENT_TIMESTAMP
//         );
//       `);
//       console.log("Database siap!");
//       await loadNotes();
//     } catch (error) {
//       console.log("Error init database:", error);
//       Alert.alert("Error", "Gagal inisialisasi database");
//     } finally {
//       setLoading(false);
//     }
//   };

//   const loadNotes = async () => {
//     try {
//       let query = "SELECT * FROM notes ORDER BY created_at DESC";
//       const result = await db.getAllAsync(query);
//       setNotes(result as Note[]);
//     } catch (error) {
//       console.log("Error load notes:", error);
//     }
//   };

//   const addNote = async () => {
//     if (!inputTitle.trim()) return;

//     const id = Date.now().toString() + Math.random().toString(36).substr(2, 5);
//     const newNote: Note = {
//       id,
//       title: inputTitle.trim(),
//       content: inputContent.trim(),
//       completed: 0,
//       created_at: new Date().toISOString(),
//     };

//     try {
//       await db.runAsync(
//         "INSERT INTO notes (id, title, content, completed, created_at) VALUES (?, ?, ?, ?, ?)",
//         [newNote.id, newNote.title, newNote.content, newNote.completed, newNote.created_at]
//       );
      
//       setNotes(prev => [newNote, ...prev]);
//       setInputTitle("");
//       setInputContent("");
//       setAddDialogVisible(false);
//     } catch (error) {
//       console.log("Error add note:", error);
//       Alert.alert("Error", "Gagal menambah catatan");
//     }
//   };

//   const deleteNote = async (id: string) => {
//     try {
//       await db.runAsync("DELETE FROM notes WHERE id = ?", [id]);
//       setNotes(prev => prev.filter(note => note.id !== id));
//     } catch (error) {
//       console.log("Error delete note:", error);
//       Alert.alert("Error", "Gagal menghapus catatan");
//     }
//   };

//   const toggleComplete = async (id: string) => {
//     try {
//       const note = notes.find(n => n.id === id);
//       if (!note) return;

//       const newStatus = note.completed === 1 ? 0 : 1;
      
//       await db.runAsync(
//         "UPDATE notes SET completed = ? WHERE id = ?",
//         [newStatus, id]
//       );

//       setNotes(prev =>
//         prev.map(note =>
//           note.id === id ? { ...note, completed: newStatus } : note
//         )
//       );
//     } catch (error) {
//       console.log("Error toggle note:", error);
//     }
//   };

//   const updateNote = async () => {
//     if (!selectedNote || !inputTitle.trim()) return;

//     try {
//       await db.runAsync(
//         "UPDATE notes SET title = ?, content = ? WHERE id = ?",
//         [inputTitle.trim(), inputContent.trim(), selectedNote.id]
//       );

//       setNotes(prev =>
//         prev.map(n =>
//           n.id === selectedNote.id 
//             ? { ...n, title: inputTitle.trim(), content: inputContent.trim() } 
//             : n
//         )
//       );

//       setEditDialogVisible(false);
//       setSelectedNote(null);
//       setInputTitle("");
//       setInputContent("");
//     } catch (error) {
//       console.log("Error update note:", error);
//       Alert.alert("Error", "Gagal mengupdate catatan");
//     }
//   };

//   const openEditDialog = (note: Note) => {
//     setSelectedNote(note);
//     setInputTitle(note.title);
//     setInputContent(note.content);
//     setEditDialogVisible(true);
//   };

//   const openViewDialog = (note: Note) => {
//     setSelectedNote(note);
//     setViewDialogVisible(true);
//   };

//   const confirmDelete = (id: string) => {
//     Alert.alert(
//       'Hapus Catatan',
//       'Yakin ingin menghapus catatan ini?',
//       [
//         { text: 'Batal', style: 'cancel' },
//         { text: 'Hapus', onPress: () => deleteNote(id), style: 'destructive' }
//       ]
//     );
//   };

//   const getFilteredNotes = () => {
//     if (filter === 'completed') return notes.filter(n => n.completed === 1);
//     if (filter === 'pending') return notes.filter(n => n.completed === 0);
//     return notes;
//   };

//   const formatDate = (dateString: string) => {
//     const date = new Date(dateString);
//     const now = new Date();
//     const diff = now.getTime() - date.getTime();
//     const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
//     if (days === 0) return 'Hari ini';
//     if (days === 1) return 'Kemarin';
//     if (days < 7) return `${days} hari lalu`;
//     return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
//   };

//   if (loading) {
//     return (
//       <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.colors.background }}>
//         <ActivityIndicator size="large" color={theme.colors.primary} />
//         <Text style={{ marginTop: 16, color: '#666' }}>Memuat catatan...</Text>
//       </SafeAreaView>
//     );
//   }

//   const filteredNotes = getFilteredNotes();

//   return (
//     <PaperProvider theme={theme}>
//       <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
//         {/* Header */}
//         <Appbar.Header style={{ backgroundColor: theme.colors.surface }}>
//           <Appbar.Content 
//             title="Notes App" 
//             titleStyle={{ fontSize: 24, fontWeight: 'bold', color: theme.colors.primary }}
//           />
//           <Appbar.Action 
//             icon="plus" 
//             size={24}
//             iconColor={theme.colors.primary}
//             onPress={() => {
//               setInputTitle("");
//               setInputContent("");
//               setAddDialogVisible(true);
//             }} 
//           />
//         </Appbar.Header>

//         {/* Filter Chips */}
//         <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
//           <ScrollView horizontal showsHorizontalScrollIndicator={false}>
//             <Chip
//               selected={filter === 'all'}
//               onPress={() => setFilter('all')}
//               style={{ marginRight: 8 }}
//               showSelectedCheck={false}
//               selectedColor={theme.colors.primary}
//             >
//               Semua ({notes.length})
//             </Chip>
//             <Chip
//               selected={filter === 'pending'}
//               onPress={() => setFilter('pending')}
//               style={{ marginRight: 8 }}
//               showSelectedCheck={false}
//               selectedColor={theme.colors.primary}
//             >
//               Pending ({notes.filter(n => n.completed === 0).length})
//             </Chip>
//             <Chip
//               selected={filter === 'completed'}
//               onPress={() => setFilter('completed')}
//               showSelectedCheck={false}
//               selectedColor={theme.colors.primary}
//             >
//               Selesai ({notes.filter(n => n.completed === 1).length})
//             </Chip>
//           </ScrollView>
//         </View>

//         <Divider />

//         {/* Notes List */}
//         <ScrollView 
//           style={{ flex: 1 }} 
//           contentContainerStyle={{ padding: 16 }}
//           showsVerticalScrollIndicator={false}
//         >
//           {filteredNotes.length === 0 ? (
//             <View style={{ 
//               flex: 1, 
//               justifyContent: 'center', 
//               alignItems: 'center', 
//               paddingVertical: 60 
//             }}>
//               <Text style={{ fontSize: 16, color: '#999', textAlign: 'center' }}>
//                 {filter === 'all' 
//                   ? 'Belum ada catatan. Yuk buat catatan pertama!' 
//                   : filter === 'pending' 
//                   ? 'Tidak ada catatan pending'
//                   : 'Tidak ada catatan selesai'}
//               </Text>
//             </View>
//           ) : (
//             filteredNotes.map((note, index) => (
//               <Animated.View
//                 key={note.id}
//                 entering={FadeInDown.delay(index * 100)}
//                 exiting={FadeOutUp}
//                 layout={Layout.springify()}
//               >
//                 <TouchableOpacity
//                   onPress={() => openViewDialog(note)}
//                   activeOpacity={0.7}
//                 >
//                   <View style={{
//                     backgroundColor: note.completed === 1 ? '#f8fafc' : '#ffffff',
//                     borderRadius: 16,
//                     marginBottom: 12,
//                     padding: 16,
//                     shadowColor: '#000',
//                     shadowOffset: { width: 0, height: 2 },
//                     shadowOpacity: 0.05,
//                     shadowRadius: 8,
//                     elevation: 3,
//                     borderWidth: 1,
//                     borderColor: note.completed === 1 ? '#e2e8f0' : '#f1f5f9',
//                   }}>
//                     <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
//                       <View style={{ flex: 1 }}>
//                         <View style={{ flexDirection: 'row', alignItems: 'center' }}>
//                           <TouchableOpacity onPress={() => toggleComplete(note.id)}>
//                             <View style={{
//                               width: 24,
//                               height: 24,
//                               borderRadius: 12,
//                               borderWidth: 2,
//                               borderColor: note.completed === 1 ? theme.colors.primary : '#cbd5e1',
//                               backgroundColor: note.completed === 1 ? theme.colors.primary : 'transparent',
//                               marginRight: 12,
//                               justifyContent: 'center',
//                               alignItems: 'center',
//                             }}>
//                               {note.completed === 1 && (
//                                 <Text style={{ color: 'white', fontSize: 14 }}>✓</Text>
//                               )}
//                             </View>
//                           </TouchableOpacity>
//                           <View style={{ flex: 1 }}>
//                             <Text style={{
//                               fontSize: 18,
//                               fontWeight: '600',
//                               color: note.completed === 1 ? '#94a3b8' : '#1e293b',
//                               textDecorationLine: note.completed === 1 ? 'line-through' : 'none',
//                               marginBottom: 4,
//                             }}>
//                               {note.title}
//                             </Text>
//                             {note.content ? (
//                               <Text 
//                                 numberOfLines={2} 
//                                 style={{ 
//                                   color: note.completed === 1 ? '#cbd5e1' : '#64748b',
//                                   fontSize: 14,
//                                 }}
//                               >
//                                 {note.content}
//                               </Text>
//                             ) : null}
//                             <Text style={{ 
//                               color: '#94a3b8', 
//                               fontSize: 12, 
//                               marginTop: 8 
//                             }}>
//                               {formatDate(note.created_at)}
//                             </Text>
//                           </View>
//                         </View>
//                       </View>
//                       <View style={{ flexDirection: 'row' }}>
//                         <IconButton
//                           icon="pencil"
//                           size={20}
//                           iconColor={theme.colors.primary}
//                           onPress={() => openEditDialog(note)}
//                         />
//                         <IconButton
//                           icon="delete"
//                           size={20}
//                           iconColor={theme.colors.error}
//                           onPress={() => confirmDelete(note.id)}
//                         />
//                       </View>
//                     </View>
//                   </View>
//                 </TouchableOpacity>
//               </Animated.View>
//             ))
//           )}
//         </ScrollView>

//         {/* Dialog Tambah Catatan */}
//         <Portal>
//           <Dialog 
//             visible={addDialogVisible} 
//             onDismiss={() => setAddDialogVisible(false)}
//             style={{ backgroundColor: theme.colors.surface, borderRadius: 24 }}
//           >
//             <Dialog.Title style={{ fontSize: 20, fontWeight: 'bold', color: theme.colors.primary }}>
//               Buat Catatan Baru
//             </Dialog.Title>
//             <Dialog.Content>
//               <TextInput
//                 label="Judul"
//                 value={inputTitle}
//                 onChangeText={setInputTitle}
//                 mode="outlined"
//                 style={{ marginBottom: 16 }}
//                 outlineColor="#e2e8f0"
//                 activeOutlineColor={theme.colors.primary}
//               />
//               <TextInput
//                 label="Isi Catatan"
//                 value={inputContent}
//                 onChangeText={setInputContent}
//                 mode="outlined"
//                 multiline
//                 numberOfLines={4}
//                 style={{ minHeight: 120, textAlignVertical: 'top' }}
//                 outlineColor="#e2e8f0"
//                 activeOutlineColor={theme.colors.primary}
//               />
//             </Dialog.Content>
//             <Dialog.Actions style={{ paddingHorizontal: 24, paddingBottom: 24 }}>
//               <Button 
//                 onPress={() => setAddDialogVisible(false)}
//                 textColor="#64748b"
//               >
//                 Batal
//               </Button>
//               <Button 
//                 onPress={addNote}
//                 mode="contained"
//                 style={{ backgroundColor: theme.colors.primary, marginLeft: 8 }}
//                 disabled={!inputTitle.trim()}
//               >
//                 Simpan
//               </Button>
//             </Dialog.Actions>
//           </Dialog>
//         </Portal>

//         {/* Dialog Edit Catatan */}
//         <Portal>
//           <Dialog 
//             visible={editDialogVisible} 
//             onDismiss={() => {
//               setEditDialogVisible(false);
//               setSelectedNote(null);
//               setInputTitle("");
//               setInputContent("");
//             }}
//             style={{ backgroundColor: theme.colors.surface, borderRadius: 24 }}
//           >
//             <Dialog.Title style={{ fontSize: 20, fontWeight: 'bold', color: theme.colors.primary }}>
//               Edit Catatan
//             </Dialog.Title>
//             <Dialog.Content>
//               <TextInput
//                 label="Judul"
//                 value={inputTitle}
//                 onChangeText={setInputTitle}
//                 mode="outlined"
//                 style={{ marginBottom: 16 }}
//                 outlineColor="#e2e8f0"
//                 activeOutlineColor={theme.colors.primary}
//               />
//               <TextInput
//                 label="Isi Catatan"
//                 value={inputContent}
//                 onChangeText={setInputContent}
//                 mode="outlined"
//                 multiline
//                 numberOfLines={4}
//                 style={{ minHeight: 120, textAlignVertical: 'top' }}
//                 outlineColor="#e2e8f0"
//                 activeOutlineColor={theme.colors.primary}
//               />
//             </Dialog.Content>
//             <Dialog.Actions style={{ paddingHorizontal: 24, paddingBottom: 24 }}>
//               <Button 
//                 onPress={() => {
//                   setEditDialogVisible(false);
//                   setSelectedNote(null);
//                   setInputTitle("");
//                   setInputContent("");
//                 }}
//                 textColor="#64748b"
//               >
//                 Batal
//               </Button>
//               <Button 
//                 onPress={updateNote}
//                 mode="contained"
//                 style={{ backgroundColor: theme.colors.primary, marginLeft: 8 }}
//                 disabled={!inputTitle.trim()}
//               >
//                 Update
//               </Button>
//             </Dialog.Actions>
//           </Dialog>
//         </Portal>

//         {/* Dialog Lihat Catatan */}
//         <Portal>
//           <Dialog 
//             visible={viewDialogVisible} 
//             onDismiss={() => {
//               setViewDialogVisible(false);
//               setSelectedNote(null);
//             }}
//             style={{ backgroundColor: theme.colors.surface, borderRadius: 24 }}
//           >
//             <Dialog.Title style={{ fontSize: 20, fontWeight: 'bold', color: theme.colors.primary }}>
//               {selectedNote?.title}
//             </Dialog.Title>
//             <Dialog.Content>
//               {selectedNote?.content ? (
//                 <Text style={{ fontSize: 16, color: '#334155', lineHeight: 24 }}>
//                   {selectedNote.content}
//                 </Text>
//               ) : (
//                 <Text style={{ fontSize: 16, color: '#94a3b8', fontStyle: 'italic' }}>
//                   Tidak ada catatan
//                 </Text>
//               )}
//               <View style={{ 
//                 flexDirection: 'row', 
//                 justifyContent: 'space-between', 
//                 alignItems: 'center',
//                 marginTop: 20,
//                 paddingTop: 16,
//                 borderTopWidth: 1,
//                 borderTopColor: '#f1f5f9'
//               }}>
//                 <Chip 
//                   icon={selectedNote?.completed === 1 ? "check" : "clock-outline"}
//                   selectedColor={selectedNote?.completed === 1 ? theme.colors.primary : theme.colors.secondary}
//                 >
//                   {selectedNote?.completed === 1 ? 'Selesai' : 'Pending'}
//                 </Chip>
//                 <Text style={{ color: '#94a3b8', fontSize: 12 }}>
//                   {selectedNote && formatDate(selectedNote.created_at)}
//                 </Text>
//               </View>
//             </Dialog.Content>
//             <Dialog.Actions style={{ paddingHorizontal: 24, paddingBottom: 24 }}>
//               <Button 
//                 onPress={() => {
//                   setViewDialogVisible(false);
//                   setSelectedNote(null);
//                 }}
//                 mode="contained"
//                 style={{ backgroundColor: theme.colors.primary }}
//               >
//                 Tutup
//               </Button>
//             </Dialog.Actions>
//           </Dialog>
//         </Portal>
//       </SafeAreaView>
//     </PaperProvider>
//   );
// }