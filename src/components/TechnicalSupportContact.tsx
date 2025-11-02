import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { X, Phone, MessageCircle, Send, Headphones } from 'lucide-react';

interface TechnicalSupportContactProps {
  onClose: () => void;
  orderId?: string;
}

interface Message {
  id: string;
  sender_id: string;
  sender_type: 'user' | 'technician';
  message: string;
  created_at: string;
}

export function TechnicalSupportContact({ onClose, orderId }: TechnicalSupportContactProps) {
  const { user } = useAuth();
  const [view, setView] = useState<'options' | 'chat'>('options');
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const supportPhones = [
    { label: '24小时热线', number: '400-888-9999' },
    { label: '技术专线', number: '400-666-8888' },
    { label: '应急热线', number: '400-999-7777' },
  ];

  useEffect(() => {
    if (view === 'chat' && user) {
      initChat();
    }
  }, [view, user]);

  useEffect(() => {
    if (sessionId) {
      fetchMessages();
      const subscription = subscribeToMessages();
      return () => {
        subscription.unsubscribe();
      };
    }
  }, [sessionId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const initChat = async () => {
    if (!user) return;

    try {
      const { data: existingSession } = await supabase
        .from('support_chat_sessions')
        .select('id')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .maybeSingle();

      if (existingSession) {
        setSessionId(existingSession.id);
      } else {
        const { data: newSession, error } = await supabase
          .from('support_chat_sessions')
          .insert({
            user_id: user.id,
            order_id: orderId,
            status: 'active',
          })
          .select()
          .single();

        if (error) throw error;
        setSessionId(newSession.id);

        await supabase.from('support_chat_messages').insert({
          session_id: newSession.id,
          sender_type: 'technician',
          message: '您好！我是技术支持人员，请问有什么可以帮您？',
        });
      }
    } catch (error) {
      console.error('Error initializing chat:', error);
    }
  };

  const fetchMessages = async () => {
    if (!sessionId) return;

    try {
      const { data, error } = await supabase
        .from('support_chat_messages')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setMessages(data || []);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const subscribeToMessages = () => {
    return supabase
      .channel(`support_chat:${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'support_chat_messages',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
        }
      )
      .subscribe();
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !sessionId || !user) return;

    try {
      const { error } = await supabase.from('support_chat_messages').insert({
        session_id: sessionId,
        sender_id: user.id,
        sender_type: 'user',
        message: newMessage.trim(),
      });

      if (error) throw error;
      setNewMessage('');

      setTimeout(async () => {
        const responses = [
          '我已经收到您的问题，正在为您查询相关信息...',
          '明白了，让我为您详细说明一下。',
          '这个问题我们遇到过，请按照以下步骤操作...',
          '好的，我会尽快为您处理这个问题。',
        ];
        const randomResponse = responses[Math.floor(Math.random() * responses.length)];

        await supabase.from('support_chat_messages').insert({
          session_id: sessionId,
          sender_type: 'technician',
          message: randomResponse,
        });
      }, 2000);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCall = (number: string) => {
    window.location.href = `tel:${number}`;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col">
        <div className="bg-gradient-to-r from-orange-600 to-red-600 p-6 flex justify-between items-center rounded-t-2xl">
          <div className="flex items-center gap-3">
            <Headphones className="h-8 w-8 text-white" />
            <div>
              <h2 className="text-2xl font-bold text-white">
                {view === 'options' ? '联系技术人员' : '在线客服'}
              </h2>
              <p className="text-orange-50 text-sm">
                {view === 'options' ? '选择联系方式' : '实时在线支持'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {view === 'options' ? (
          <div className="p-8 space-y-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-800">
                我们的技术团队随时为您服务，您可以选择电话联系或在线消息沟通。
              </p>
            </div>

            <div className="space-y-4">
              <h3 className="font-bold text-gray-900 text-lg">拨打电话</h3>
              <div className="grid grid-cols-1 gap-3">
                {supportPhones.map((phone, index) => (
                  <button
                    key={index}
                    onClick={() => handleCall(phone.number)}
                    className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl p-5 hover:from-green-100 hover:to-emerald-100 hover:border-green-300 transition-all text-left group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="bg-green-600 p-3 rounded-full group-hover:scale-110 transition-transform">
                          <Phone className="h-6 w-6 text-white" />
                        </div>
                        <div>
                          <div className="font-bold text-gray-900 mb-1">{phone.label}</div>
                          <div className="text-2xl font-bold text-green-600">{phone.number}</div>
                        </div>
                      </div>
                      <div className="text-green-600 text-sm font-medium">点击拨打</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t pt-6">
              <h3 className="font-bold text-gray-900 text-lg mb-4">在线消息</h3>
              <button
                onClick={() => setView('chat')}
                className="w-full bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 text-white font-semibold py-4 rounded-xl transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-3"
              >
                <MessageCircle className="h-6 w-6" />
                <span>开始在线对话</span>
              </button>
              <p className="text-xs text-gray-500 text-center mt-2">
                平均响应时间：30秒内
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto p-6 bg-gray-50 space-y-4">
              {messages.length === 0 ? (
                <div className="text-center text-gray-400 py-8">
                  <MessageCircle className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>正在连接技术支持...</p>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.sender_type === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl ${
                        msg.sender_type === 'user'
                          ? 'bg-orange-600 text-white'
                          : 'bg-white text-gray-800 shadow-md'
                      }`}
                    >
                      {msg.sender_type === 'technician' && (
                        <div className="flex items-center gap-2 mb-1">
                          <Headphones className="h-4 w-4 text-orange-600" />
                          <span className="text-xs font-semibold text-orange-600">技术支持</span>
                        </div>
                      )}
                      <p className="text-sm break-words">{msg.message}</p>
                      <p
                        className={`text-xs mt-1 ${
                          msg.sender_type === 'user' ? 'text-orange-100' : 'text-gray-500'
                        }`}
                      >
                        {new Date(msg.created_at).toLocaleString('zh-CN', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-4 bg-white border-t">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="输入您的问题..."
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!newMessage.trim()}
                  className="px-6 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <Send className="h-5 w-5" />
                  发送
                </button>
              </div>
              <button
                onClick={() => setView('options')}
                className="mt-3 text-sm text-gray-600 hover:text-gray-800 underline"
              >
                返回选择联系方式
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
