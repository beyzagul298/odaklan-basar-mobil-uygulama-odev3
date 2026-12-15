import 'react-native-url-polyfill/auto';
import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList, Modal, ActivityIndicator,
  Animated, Alert, StyleSheet, KeyboardAvoidingView, Platform, RefreshControl, ScrollView,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// ====== AYARLAR: Supabase > Project Settings > API ======
const SUPABASE_URL = 'https://yrkrnodydreoizxjvgjf.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_9nwkz2E5nDAXgu954sKA0w_BQhIE1cE'; // sadece anon key! service_role ASLA
// ========================================================

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

// ---------- Tema ----------
const C = {
  bg: '#F5F6FB', primary: '#4F46E5', primaryDark: '#3730A3', text: '#1F2937', muted: '#6B7280',
  white: '#FFFFFF', border: '#E5E7EB',
  pink: '#FCE7F3', pinkBorder: '#F472B6', pinkText: '#9D174D',
  gray: '#E5E7EB', grayBorder: '#9CA3AF', grayText: '#6B7280',
};
const PRIORITIES = {
  high: { label: 'Yüksek', color: '#EF4444', bg: '#FEE2E2', order: 0 },
  medium: { label: 'Orta', color: '#F59E0B', bg: '#FEF3C7', order: 1 },
  low: { label: 'Düşük', color: '#10B981', bg: '#D1FAE5', order: 2 },
};

// ---------- Tarih yardımcıları ----------
const pad = (n) => String(n).padStart(2, '0');
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayISO = () => toISO(new Date());
const addDays = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number);
  return toISO(new Date(y, m - 1, d + n));
};
const MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const formatDate = (iso) => {
  const t = todayISO();
  if (iso === t) return 'Bugün';
  if (iso === addDays(t, 1)) return 'Yarın';
  if (iso === addDays(t, -1)) return 'Dün';
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
const statusOf = (t, td) => (t.completed ? 'done' : t.due_date < td ? 'overdue' : 'active');

const translateError = (msg = '') => {
  if (msg.includes('Invalid login credentials')) return 'E-posta veya şifre hatalı.';
  if (msg.includes('already registered')) return 'Bu e-posta zaten kayıtlı. Giriş yapmayı dene.';
  if (msg.includes('Email not confirmed')) return 'E-postanı doğrulaman gerekiyor.';
  if (msg.includes('Network request failed')) return 'İnternet bağlantısı kurulamadı.';
  return msg;
};

// ================= GİRİŞ EKRANI =================
function AuthScreen() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 700, useNativeDriver: true }).start();
  }, [fade]);

  const submit = async () => {
    setError(''); setInfo('');
    if (!email.trim() || password.length < 6) {
      setError('Geçerli bir e-posta ve en az 6 karakterli şifre gir.');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'login') {
        const { error: e } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (e) throw e;
      } else {
        const { data, error: e } = await supabase.auth.signUp({ email: email.trim(), password });
        if (e) throw e;
        if (!data.session) setInfo('Kayıt başarılı! E-postandaki bağlantıyla hesabını doğrula, sonra giriş yap.');
      }
    } catch (e) {
      setError(translateError(e.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[s.flex, { backgroundColor: C.primary }]}>
      <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.authWrap} keyboardShouldPersistTaps="handled">
          <Animated.View style={{ opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }] }}>
            <Text style={s.logo}>🎯</Text>
            <Text style={s.brand}>Odak</Text>
            <Text style={s.tagline}>Günlük işlerini öncelik ve tarihe göre düzenle.</Text>

            <View style={s.authCard}>
              <Text style={s.authTitle}>{mode === 'login' ? 'Tekrar hoş geldin 👋' : 'Hesap oluştur ✨'}</Text>
              <TextInput style={s.input} placeholder="E-posta" placeholderTextColor="#9CA3AF" autoCapitalize="none"
                keyboardType="email-address" value={email} onChangeText={setEmail} />
              <TextInput style={s.input} placeholder="Şifre (en az 6 karakter)" placeholderTextColor="#9CA3AF"
                secureTextEntry value={password} onChangeText={setPassword} />
              {!!error && <Text style={s.error}>{error}</Text>}
              {!!info && <Text style={s.info}>{info}</Text>}
              <TouchableOpacity style={s.primaryBtn} onPress={submit} disabled={loading} activeOpacity={0.85}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.primaryBtnText}>{mode === 'login' ? 'Giriş Yap' : 'Kayıt Ol'}</Text>}
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); setInfo(''); }}>
                <Text style={s.link}>{mode === 'login' ? 'Hesabın yok mu? Kayıt ol' : 'Zaten hesabın var mı? Giriş yap'}</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ================= GÖREV KARTI =================
function TaskCard({ task, index, onToggle, onEdit, onDelete }) {
  const td = todayISO();
  const status = statusOf(task, td);
  const p = PRIORITIES[task.priority];
  const enter = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;
  const first = useRef(true);

  useEffect(() => {
    Animated.timing(enter, { toValue: 1, duration: 350, delay: Math.min(index, 8) * 50, useNativeDriver: true }).start();
  }, [enter, index]);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    Animated.sequence([
      Animated.timing(pop, { toValue: 0.95, duration: 90, useNativeDriver: true }),
      Animated.spring(pop, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
  }, [task.completed, pop]);

  const look = {
    done: { bg: C.pink, border: C.pinkBorder, text: C.pinkText, sub: '#BE185D' },
    overdue: { bg: C.gray, border: C.grayBorder, text: C.grayText, sub: C.grayText },
    active: { bg: p.bg, border: p.color, text: C.text, sub: C.muted },
  }[status];

  return (
    <Animated.View style={{
      opacity: enter,
      transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }, { scale: pop }],
    }}>
      <View style={[s.card, { backgroundColor: look.bg, borderColor: look.border }]}>
        {status === 'done' && (<>
          <Text style={[s.corner, { top: 4, left: 6 }]}>✅</Text>
          <Text style={[s.corner, { top: 4, right: 6 }]}>👏</Text>
          <Text style={[s.corner, { bottom: 4, left: 6 }]}>👍</Text>
          <Text style={[s.corner, { bottom: 4, right: 6 }]}>❤️</Text>
        </>)}
        {status === 'overdue' && (<>
          <Text style={[s.corner, { top: 4, right: 6 }]}>😢</Text>
          <Text style={[s.corner, { bottom: 4, left: 6 }]}>😞</Text>
          <Text style={[s.corner, { bottom: 4, right: 6 }]}>😔</Text>
        </>)}

        <View style={s.cardRow}>
          <TouchableOpacity onPress={() => onToggle(task)} hitSlop={10}
            style={[s.check, { borderColor: status === 'done' ? C.pinkBorder : look.border, backgroundColor: status === 'done' ? C.pinkBorder : C.white }]}>
            {status === 'done' && <Text style={s.checkMark}>✓</Text>}
          </TouchableOpacity>

          <TouchableOpacity style={s.flex} onPress={() => onEdit(task)} activeOpacity={0.7}>
            <Text style={[s.cardTitle, { color: look.text }, status === 'done' && { textDecorationLine: 'line-through' }]} numberOfLines={2}>
              {task.title}
            </Text>
            <View style={s.metaRow}>
              <View style={[s.badge, { backgroundColor: status === 'overdue' ? C.grayBorder : p.color }]}>
                <Text style={s.badgeText}>{p.label}</Text>
              </View>
              <Text style={[s.metaText, { color: look.sub }]}>
                {status === 'overdue' ? `Yapılmadı • ${formatDate(task.due_date)}` : `📅 ${formatDate(task.due_date)}`}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => onDelete(task)} hitSlop={10} style={s.delBtn}>
            <Text style={{ fontSize: 18 }}>🗑️</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

// ================= GÖREV EKLE / DÜZENLE =================
function TaskModal({ visible, task, saving, onClose, onSave }) {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('medium');
  const [date, setDate] = useState(todayISO());

  useEffect(() => {
    if (visible) {
      setTitle(task ? task.title : '');
      setPriority(task ? task.priority : 'medium');
      setDate(task ? task.due_date : todayISO());
    }
  }, [visible, task]);

  const quick = [['Bugün', 0], ['Yarın', 1], ['3 gün', 3], ['1 hafta', 7]];
  const minus = () => { const n = addDays(date, -1); if (n >= todayISO()) setDate(n); };

  const save = () => {
    if (!title.trim()) { Alert.alert('Eksik bilgi', 'Lütfen görev adını yaz.'); return; }
    onSave({ title: title.trim(), priority, due_date: date });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={s.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <TouchableOpacity style={s.flex} activeOpacity={1} onPress={onClose} />
        <View style={s.sheet}>
          <View style={s.handle} />
          <Text style={s.sheetTitle}>{task ? 'Görevi Düzenle ✏️' : 'Yeni Görev ✨'}</Text>

          <Text style={s.label}>Görev</Text>
          <TextInput style={s.input} placeholder="Örn. Resim çiz 🎨" placeholderTextColor="#9CA3AF"
            value={title} onChangeText={setTitle} maxLength={120} />

          <Text style={s.label}>Öncelik</Text>
          <View style={s.row}>
            {Object.entries(PRIORITIES).map(([key, v]) => {
              const sel = priority === key;
              return (
                <TouchableOpacity key={key} onPress={() => setPriority(key)} activeOpacity={0.8}
                  style={[s.prio, { borderColor: v.color, backgroundColor: sel ? v.color : v.bg }]}>
                  <Text style={{ color: sel ? '#fff' : v.color, fontWeight: '700' }}>{v.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={s.label}>Son tarih</Text>
          <View style={s.stepper}>
            <TouchableOpacity style={s.stepBtn} onPress={minus}><Text style={s.stepTxt}>−</Text></TouchableOpacity>
            <Text style={s.stepDate}>📅 {formatDate(date)}</Text>
            <TouchableOpacity style={s.stepBtn} onPress={() => setDate(addDays(date, 1))}><Text style={s.stepTxt}>+</Text></TouchableOpacity>
          </View>
          <View style={[s.row, { marginTop: 8 }]}>
            {quick.map(([l, n]) => (
              <TouchableOpacity key={l} style={s.quick} onPress={() => setDate(addDays(todayISO(), n))}>
                <Text style={s.quickTxt}>{l}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={[s.primaryBtn, { marginTop: 20 }]} onPress={save} disabled={saving} activeOpacity={0.85}>
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.primaryBtnText}>{task ? 'Kaydet' : 'Görevi Ekle'}</Text>}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ================= ANA EKRAN =================
function TasksScreen({ user }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('today');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [tabsW, setTabsW] = useState(0);
  const indicator = useRef(new Animated.Value(0)).current;

  const TABS = [['today', 'Bugün'], ['upcoming', 'Yaklaşan'], ['done', 'Tamamlanan']];

  const load = useCallback(async (silent) => {
    if (!silent) setLoading(true);
    const { data, error: e } = await supabase.from('tasks').select('*')
      .order('due_date', { ascending: true }).order('created_at', { ascending: false });
    if (e) setError('Görevler yüklenemedi: ' + translateError(e.message));
    else { setError(''); setTasks(data || []); }
    setLoading(false); setRefreshing(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const idx = TABS.findIndex(([k]) => k === tab);
    Animated.spring(indicator, { toValue: idx, friction: 8, tension: 70, useNativeDriver: true }).start();
  }, [tab, indicator]);

  const td = todayISO();
  const counts = useMemo(() => ({
    today: tasks.filter((t) => !t.completed && t.due_date <= td).length,
    upcoming: tasks.filter((t) => !t.completed && t.due_date > td).length,
    done: tasks.filter((t) => t.completed).length,
  }), [tasks, td]);

  const visible = useMemo(() => {
    let list = tasks.filter((t) => {
      if (tab === 'today') return !t.completed && t.due_date <= td;
      if (tab === 'upcoming') return !t.completed && t.due_date > td;
      return t.completed;
    });
    if (filter !== 'all') list = list.filter((t) => t.priority === filter);
    if (search.trim()) list = list.filter((t) => t.title.toLowerCase().includes(search.trim().toLowerCase()));
    return [...list].sort((a, b) => {
      if (tab === 'done') return (b.completed_at || '').localeCompare(a.completed_at || '');
      const ao = a.due_date < td ? 1 : 0, bo = b.due_date < td ? 1 : 0;
      if (ao !== bo) return ao - bo; // gecikenler en alta
      const pa = PRIORITIES[a.priority].order - PRIORITIES[b.priority].order;
      return pa !== 0 ? pa : a.due_date.localeCompare(b.due_date);
    });
  }, [tasks, tab, filter, search, td]);

  const openNew = () => { setEditing(null); setModalOpen(true); };
  const openEdit = (t) => { setEditing(t); setModalOpen(true); };

  const save = async (payload) => {
    setSaving(true);
    try {
      if (editing) {
        const { data, error: e } = await supabase.from('tasks').update(payload).eq('id', editing.id).select().single();
        if (e) throw e;
        setTasks((prev) => prev.map((x) => (x.id === data.id ? data : x)));
      } else {
        const { data, error: e } = await supabase.from('tasks').insert(payload).select().single();
        if (e) throw e;
        setTasks((prev) => [...prev, data]);
      }
      setModalOpen(false);
    } catch (e) {
      Alert.alert('Hata', translateError(e.message));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (t) => {
    const completed = !t.completed;
    const completed_at = completed ? new Date().toISOString() : null;
    setTasks((prev) => prev.map((x) => (x.id === t.id ? { ...x, completed, completed_at } : x)));
    const { error: e } = await supabase.from('tasks').update({ completed, completed_at }).eq('id', t.id);
    if (e) { Alert.alert('Hata', translateError(e.message)); load(true); }
  };

  const remove = (t) => {
    Alert.alert('Görevi sil', `"${t.title}" silinsin mi?`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: async () => {
        const { error: e } = await supabase.from('tasks').delete().eq('id', t.id);
        if (e) Alert.alert('Hata', translateError(e.message));
        else setTasks((prev) => prev.filter((x) => x.id !== t.id));
      } },
    ]);
  };

  const logout = () => Alert.alert('Çıkış', 'Çıkış yapmak istiyor musun?', [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Çıkış Yap', onPress: () => supabase.auth.signOut() },
  ]);

  const total = tasks.length;
  const pct = total ? Math.round((counts.done / total) * 100) : 0;
  const tabW = tabsW ? (tabsW - 8) / 3 : 0;
  const empty = {
    today: ['🌤️', 'Bugün için görev yok', 'Yeni bir görev ekleyerek güne başla.'],
    upcoming: ['🗓️', 'Yaklaşan görev yok', 'İleri tarihli görevlerin burada görünür.'],
    done: ['🎈', 'Henüz tamamlanan yok', 'Bir görevi işaretlediğinde burada pembeye boyanır.'],
  }[tab];

  return (
    <SafeAreaView style={[s.flex, { backgroundColor: C.primary }]} edges={['top']}>
      <View style={s.header}>
        <View style={s.headerTop}>
          <View style={s.flex}>
            <Text style={s.hello}>Odak 🎯</Text>
            <Text style={s.helloSub} numberOfLines={1}>{user.email}</Text>
          </View>
          <TouchableOpacity onPress={logout} style={s.logoutBtn}><Text style={s.logoutTxt}>Çıkış</Text></TouchableOpacity>
        </View>
        <View style={s.progressRow}>
          <Text style={s.progressTxt}>{counts.done}/{total} görev tamamlandı</Text>
          <Text style={s.progressTxt}>%{pct}</Text>
        </View>
        <View style={s.progressBar}><View style={[s.progressFill, { width: `${pct}%` }]} /></View>
      </View>

      <View style={s.body}>
        <View style={s.tabs} onLayout={(e) => setTabsW(e.nativeEvent.layout.width)}>
          {!!tabW && (
            <Animated.View style={[s.tabIndicator, { width: tabW, transform: [{ translateX: Animated.multiply(indicator, tabW) }] }]} />
          )}
          {TABS.map(([k, l]) => (
            <TouchableOpacity key={k} style={s.tab} onPress={() => setTab(k)} activeOpacity={0.8}>
              <Text style={[s.tabTxt, tab === k && s.tabTxtActive]}>{l} · {counts[k]}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TextInput style={[s.input, s.search]} placeholder="🔍 Görev ara..." placeholderTextColor="#9CA3AF"
          value={search} onChangeText={setSearch} />

        <View style={[s.row, { marginBottom: 10 }]}>
          {[['all', 'Tümü', C.primary], ...Object.entries(PRIORITIES).map(([k, v]) => [k, v.label, v.color])].map(([k, l, col]) => (
            <TouchableOpacity key={k} onPress={() => setFilter(k)} activeOpacity={0.8}
              style={[s.chip, { borderColor: col }, filter === k && { backgroundColor: col }]}>
              <Text style={[s.chipTxt, { color: filter === k ? '#fff' : col }]}>{l}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {!!error && (
          <TouchableOpacity onPress={() => load()} style={s.errBox}>
            <Text style={s.errTxt}>{error}{'\n'}Tekrar denemek için dokun.</Text>
          </TouchableOpacity>
        )}

        {loading ? (
          <View style={s.center}><ActivityIndicator size="large" color={C.primary} /></View>
        ) : (
          <FlatList
            data={visible}
            keyExtractor={(t) => t.id}
            renderItem={({ item, index }) => (
              <TaskCard task={item} index={index} onToggle={toggle} onEdit={openEdit} onDelete={remove} />
            )}
            contentContainerStyle={{ paddingBottom: 120 }}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(true); }} tintColor={C.primary} />}
            ListEmptyComponent={
              <View style={s.empty}>
                <Text style={{ fontSize: 54 }}>{empty[0]}</Text>
                <Text style={s.emptyTitle}>{empty[1]}</Text>
                <Text style={s.emptySub}>{empty[2]}</Text>
              </View>
            }
          />
        )}
      </View>

      <TouchableOpacity style={s.fab} onPress={openNew} activeOpacity={0.85}>
        <Text style={s.fabTxt}>＋</Text>
      </TouchableOpacity>

      <TaskModal visible={modalOpen} task={editing} saving={saving} onClose={() => setModalOpen(false)} onSave={save} />
    </SafeAreaView>
  );
}

// ================= KÖK =================
export default function App() {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);
  const configured = !SUPABASE_URL.includes('YOUR-PROJECT') && !SUPABASE_ANON_KEY.includes('YOUR-ANON');

  useEffect(() => {
    if (!configured) { setReady(true); return; }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, sess) => setSession(sess));
    return () => sub.subscription.unsubscribe();
  }, [configured]);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {!ready ? (
        <View style={[s.center, { backgroundColor: C.primary }]}><ActivityIndicator color="#fff" size="large" /></View>
      ) : !configured ? (
        <View style={[s.center, { backgroundColor: C.primary, padding: 30 }]}>
          <Text style={{ fontSize: 50 }}>⚙️</Text>
          <Text style={[s.brand, { fontSize: 22 }]}>Ayar gerekli</Text>
          <Text style={[s.tagline, { textAlign: 'center' }]}>
            App.js dosyasının üstündeki SUPABASE_URL ve SUPABASE_ANON_KEY alanlarını kendi Supabase bilgilerinle doldur.
          </Text>
        </View>
      ) : session ? <TasksScreen user={session.user} /> : <AuthScreen />}
    </SafeAreaProvider>
  );
}

// ================= STİLLER =================
const s = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', gap: 8 },

  authWrap: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  logo: { fontSize: 56, textAlign: 'center' },
  brand: { fontSize: 38, fontWeight: '800', color: '#fff', textAlign: 'center', letterSpacing: 1 },
  tagline: { color: '#E0E7FF', fontSize: 15, marginTop: 4, marginBottom: 24, textAlign: 'center' },
  authCard: { backgroundColor: '#fff', borderRadius: 24, padding: 22, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 8 },
  authTitle: { fontSize: 20, fontWeight: '700', color: C.text, marginBottom: 14 },
  input: { backgroundColor: '#F3F4F6', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 13, fontSize: 15, color: C.text, marginBottom: 10 },
  primaryBtn: { backgroundColor: C.primary, borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 4 },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  link: { color: C.primary, textAlign: 'center', marginTop: 14, fontWeight: '600' },
  error: { color: '#DC2626', marginBottom: 6, fontSize: 13 },
  info: { color: '#059669', marginBottom: 6, fontSize: 13 },

  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 22 },
  headerTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  hello: { color: '#fff', fontSize: 26, fontWeight: '800' },
  helloSub: { color: '#C7D2FE', fontSize: 13, marginTop: 2 },
  logoutBtn: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  logoutTxt: { color: '#fff', fontWeight: '600' },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  progressTxt: { color: '#E0E7FF', fontSize: 13, fontWeight: '600' },
  progressBar: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 4, backgroundColor: '#F9A8D4' },

  body: { flex: 1, backgroundColor: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 16, paddingTop: 16 },
  tabs: { flexDirection: 'row', backgroundColor: '#E5E7EB', borderRadius: 16, padding: 4, marginBottom: 12 },
  tabIndicator: { position: 'absolute', top: 4, left: 4, bottom: 4, backgroundColor: '#fff', borderRadius: 12, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center' },
  tabTxt: { color: C.muted, fontWeight: '600', fontSize: 13 },
  tabTxtActive: { color: C.primary, fontWeight: '800' },
  search: { marginBottom: 10 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5 },
  chipTxt: { fontWeight: '700', fontSize: 13 },

  card: { borderWidth: 2, borderRadius: 18, paddingVertical: 20, paddingHorizontal: 20, marginBottom: 12, overflow: 'hidden' },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  corner: { position: 'absolute', fontSize: 13 },
  check: { width: 28, height: 28, borderRadius: 14, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  checkMark: { color: '#fff', fontWeight: '900', fontSize: 15 },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6, flexWrap: 'wrap' },
  badge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  metaText: { fontSize: 12, fontWeight: '600' },
  delBtn: { padding: 4 },

  empty: { alignItems: 'center', paddingTop: 50, paddingHorizontal: 30 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: C.text, marginTop: 10 },
  emptySub: { color: C.muted, textAlign: 'center', marginTop: 4 },
  errBox: { backgroundColor: '#FEE2E2', padding: 12, borderRadius: 12, marginBottom: 10 },
  errTxt: { color: '#B91C1C', fontSize: 13 },

  fab: { position: 'absolute', right: 22, bottom: 30, width: 62, height: 62, borderRadius: 31, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center', shadowColor: C.primaryDark, shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  fabTxt: { color: '#fff', fontSize: 30, marginTop: -2 },

  overlay: { flex: 1, backgroundColor: 'rgba(17,24,39,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22, paddingBottom: 34 },
  handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: '#D1D5DB', alignSelf: 'center', marginBottom: 14 },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: C.text, marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '700', color: C.muted, marginBottom: 6, marginTop: 4 },
  prio: { flex: 1, paddingVertical: 12, borderRadius: 14, borderWidth: 2, alignItems: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F3F4F6', borderRadius: 14, padding: 6 },
  stepBtn: { width: 44, height: 40, borderRadius: 10, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  stepTxt: { fontSize: 22, fontWeight: '700', color: C.primary },
  stepDate: { flex: 1, textAlign: 'center', fontWeight: '700', color: C.text, fontSize: 15 },
  quick: { flex: 1, paddingVertical: 9, borderRadius: 12, backgroundColor: '#EEF2FF', alignItems: 'center' },
  quickTxt: { color: C.primary, fontWeight: '700', fontSize: 13 },
});