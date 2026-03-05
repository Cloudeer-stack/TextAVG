import { Component, inject, signal, computed, OnInit, effect, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameDataService, StoryNode, Choice, Item, Npc, Effect, DialogueSegment } from '../../services/game-data.service';

type ThemeType = 'dark' | 'light' | 'retro';

@Component({
  selector: 'app-preview',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="h-full w-full flex items-center justify-center p-4 md:p-8 transition-colors duration-500" [ngClass]="theme().bg">
      
      <!-- Main Game Window -->
      <div class="w-full max-w-6xl h-[90vh] rounded-2xl shadow-2xl overflow-hidden flex border transition-colors duration-500" [ngClass]="theme().panelBorder">
        
        <!-- LEFT SIDEBAR: Player Status -->
        <aside class="w-64 flex flex-col border-r hidden md:flex shrink-0 transition-colors duration-500" [ngClass]="theme().sidebar">
          
          <!-- Profile -->
          <div class="p-6 flex flex-col items-center border-b transition-colors duration-500" [ngClass]="theme().sidebarBorder">
             <div class="w-24 h-24 rounded-full border-4 overflow-hidden mb-3 transition-colors duration-500" [ngClass]="theme().avatarBorder">
               <img [src]="data.project().player.avatar || 'https://via.placeholder.com/200'" class="w-full h-full object-cover opacity-90">
             </div>
             <h2 class="font-bold text-lg">{{data.project().player.name}}</h2>
          </div>

          <!-- Stats -->
          <div class="flex-1 p-6 overflow-y-auto space-y-4">
             <h3 class="text-xs font-bold opacity-50 uppercase tracking-widest mb-2">状态数值</h3>
             @for (v of visibleVars(); track v.id) {
               <div class="p-3 rounded-lg border transition-colors duration-500" [ngClass]="theme().statCard">
                 <div class="flex justify-between text-sm mb-1">
                   <span class="opacity-70">{{v.name}}</span>
                   <span class="font-mono font-bold">{{v.value}}</span>
                 </div>
                 <div class="h-1.5 rounded-full overflow-hidden" [ngClass]="theme().progressBarBg">
                    <div class="h-full rounded-full transition-all duration-500" [ngClass]="theme().progressBarFill" [style.width.%]="(v.value > 100 ? 100 : v.value < 0 ? 0 : v.value)"></div>
                 </div>
               </div>
             }
          </div>

          <!-- Menu Buttons -->
          <div class="p-4 border-t grid grid-cols-2 gap-3 transition-colors duration-500" [ngClass]="theme().sidebarBorder">
             <button (click)="showInventory.set(true)" class="flex flex-col items-center justify-center p-2 rounded-lg transition-colors" [ngClass]="theme().iconBtn">
                <span class="text-xl mb-1">🎒</span>
                <span class="text-xs font-bold">背包</span>
             </button>
             <button (click)="showAffinity.set(true)" class="flex flex-col items-center justify-center p-2 rounded-lg transition-colors" [ngClass]="theme().iconBtn">
                <span class="text-xl mb-1">❤️</span>
                <span class="text-xs font-bold">好感度</span>
             </button>
          </div>
        </aside>

        <!-- RIGHT MAIN: Scene & Text -->
        <div class="flex-1 flex flex-col relative transition-colors duration-500" [ngClass]="theme().mainBg">
           
           <!-- Theme Switcher & Actions -->
           <div class="absolute top-4 right-4 z-20 flex gap-2">
              <div class="flex bg-black/10 backdrop-blur-md rounded-full p-1 border border-white/10 shadow-sm">
                 <button (click)="setTheme('dark')" class="w-8 h-8 rounded-full flex items-center justify-center text-sm transition-all hover:scale-110" [class.bg-slate-700]="currentTheme() === 'dark'" [class.text-white]="currentTheme() === 'dark'" title="深色模式">🌙</button>
                 <button (click)="setTheme('light')" class="w-8 h-8 rounded-full flex items-center justify-center text-sm transition-all hover:scale-110" [class.bg-white]="currentTheme() === 'light'" [class.text-amber-500]="currentTheme() === 'light'" [class.shadow-sm]="currentTheme() === 'light'" title="浅色模式">☀️</button>
                 <button (click)="setTheme('retro')" class="w-8 h-8 rounded-full flex items-center justify-center text-sm transition-all hover:scale-110" [class.bg-[#8B4513]]="currentTheme() === 'retro'" [class.text-[#f5e6d3]]="currentTheme() === 'retro'" title="古典模式">📜</button>
              </div>
              <button (click)="restart()" class="w-10 h-10 rounded-full flex items-center justify-center bg-black/10 backdrop-blur-md hover:bg-black/20 border border-white/10 transition-colors text-slate-500" title="重置预览">
                 <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
              </button>
           </div>

           <!-- Mobile Header -->
           <div class="md:hidden p-3 flex justify-between items-center shadow-sm z-10" [ngClass]="theme().sidebar">
              <span class="font-bold text-sm">TextAVG</span>
              <div class="flex gap-2">
                 <button (click)="showInventory.set(true)">🎒</button>
                 <button (click)="showAffinity.set(true)">❤️</button>
              </div>
           </div>

           <!-- Scene Image Layer -->
           @if (currentNode()?.backgroundImage) {
             <div class="h-1/3 w-full relative shrink-0 bg-slate-200 shadow-lg z-10">
                <img [src]="currentNode()?.backgroundImage" class="w-full h-full object-cover">
                <div class="absolute inset-0 bg-gradient-to-t transition-colors duration-500 pointer-events-none" [ngClass]="theme().imageGradient"></div>
             </div>
           }

           <!-- TEXT FLOW AREA (Scrollable) -->
           <div 
             #scrollContainer
             class="flex-1 overflow-y-auto relative cursor-pointer scroll-smooth" 
             [ngClass]="theme().scrollArea"
             (click)="onScreenClick()">
             
             <div class="max-w-3xl mx-auto p-6 md:p-8 flex flex-col gap-6 min-h-full pb-20">
                 
                 <!-- Render ALL visible segments in a flow -->
                 @for (seg of visibleSegments(); track seg.id) {
                    
                    <!-- 1. Character Speech -->
                    @if (seg.speakerId && getSpeaker(seg.speakerId); as speaker) {
                        <div class="flex items-end gap-3 animate-fade-in-up">
                           <!-- Avatar -->
                           <div class="w-10 h-10 md:w-12 md:h-12 rounded-full border border-white/20 shadow-sm overflow-hidden shrink-0 bg-slate-200">
                             <img [src]="speaker.avatar || 'https://via.placeholder.com/100'" class="w-full h-full object-cover">
                           </div>
                           
                           <div class="flex flex-col items-start max-w-[85%]">
                              <span class="text-xs font-bold mb-1 opacity-60 ml-1">{{speaker.name}}</span>
                              <div class="px-5 py-3 rounded-2xl rounded-bl-none shadow-sm text-sm md:text-base leading-relaxed whitespace-pre-wrap transition-colors duration-300 relative" 
                                   [ngClass]="theme().speechBubble">
                                   {{seg.text}}
                                   <!-- Current typing indicator (optional visual flair) -->
                                   @if (isLastVisible(seg)) {
                                      <span class="inline-block w-1.5 h-3 ml-1 bg-current opacity-50 animate-pulse align-middle"></span>
                                   }
                              </div>
                           </div>
                        </div>
                    } 
                    
                    <!-- 2. Narration (No Speaker) -->
                    @else {
                        <div class="animate-fade-in my-2">
                           <div class="w-full px-6 py-4 rounded-xl text-center md:text-left text-sm md:text-base leading-relaxed whitespace-pre-wrap shadow-sm border border-transparent transition-colors duration-300"
                                [ngClass]="theme().narrationBox">
                                {{seg.text}}
                           </div>
                        </div>
                    }

                 }

                 <!-- Interaction Area (Choices/Continue) - ONLY SHOW AT END OF DIALOGUE -->
                 @if (isEndOfDialogue()) {
                   <div class="mt-4 pt-6 pb-12 animate-fade-in-up space-y-3">
                      
                      @if (currentNode()?.type === 'ending') {
                          <div class="text-center py-8">
                             <h1 class="text-3xl font-black mb-2 tracking-tight" [ngClass]="theme().proseColor">THE END</h1>
                             <p class="mb-6 opacity-60">本章节 / 结局达成</p>
                             <button (click)="restart(); $event.stopPropagation()" class="px-8 py-3 rounded-full transition-all text-sm font-bold shadow-lg hover:scale-105" [ngClass]="theme().primaryBtn">
                                ↻ 重新开始
                             </button>
                          </div>
                      } @else if (availableChoices().length > 0) {
                          <div class="flex flex-col gap-3 items-center w-full max-w-md mx-auto">
                              <div class="text-xs opacity-40 uppercase tracking-widest mb-1">— 做出选择 —</div>
                              @for (choice of availableChoices(); track choice.id) {
                                <button 
                                  (click)="makeChoice(choice); $event.stopPropagation()"
                                  class="w-full text-center p-4 rounded-xl shadow-md hover:shadow-lg transition-all duration-200 border-2 relative overflow-hidden group"
                                  [ngClass]="theme().choiceBtn">
                                  <span class="font-bold relative z-10">{{choice.text}}</span>
                                  <div class="absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity bg-current"></div>
                                </button>
                              }
                          </div>
                      } @else if (currentNode()?.nextNodeId) {
                          <!-- Continue Button -->
                           <div class="flex justify-center mt-4">
                              <button 
                                  (click)="continueStory(); $event.stopPropagation()"
                                  class="px-8 py-2 rounded-full transition-all duration-200 flex items-center gap-2 group border opacity-80 hover:opacity-100 hover:scale-105 shadow-sm"
                                  [ngClass]="theme().continueBtn">
                                  <span class="font-bold text-xs tracking-widest uppercase">下一章</span>
                                  <span class="text-xs">▼</span>
                              </button>
                           </div>
                      }
                   </div>
                 } @else {
                    <!-- Hint to click for next line -->
                    <div class="h-20 flex items-center justify-center opacity-30 animate-pulse pointer-events-none select-none">
                       <span class="text-xs">点击屏幕继续 ▼</span>
                    </div>
                 }
              </div>
           </div>

        </div>

        <!-- MODALS (Inventory/Affinity) -->
        @if (showInventory()) {
          <div class="absolute inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in" (click)="showInventory.set(false)">
             <div class="rounded-xl shadow-2xl w-full max-w-lg overflow-hidden transition-colors" [ngClass]="theme().modalBg" (click)="$event.stopPropagation()">
                <div class="p-4 border-b flex justify-between items-center" [ngClass]="theme().modalHeader">
                   <h3 class="font-bold flex items-center gap-2"><span>🎒</span> 背包物品</h3>
                   <button (click)="showInventory.set(false)" class="opacity-50 hover:opacity-100">✕</button>
                </div>
                <div class="p-6 max-h-[60vh] overflow-y-auto">
                   @if (inventoryList().length === 0) {
                      <div class="text-center opacity-50 py-8">背包是空的</div>
                   } @else {
                      <div class="grid gap-3">
                         @for (item of inventoryList(); track item.id) {
                            <div class="flex gap-4 p-3 border rounded-lg hover:border-blue-300 transition-colors" [ngClass]="theme().modalItemBorder">
                               <div class="w-12 h-12 rounded-lg flex items-center justify-center text-2xl shrink-0" [ngClass]="theme().modalIconBg">
                                  {{item.type === 'clue' ? '🔍' : '📦'}}
                               </div>
                               <div>
                                  <div class="font-bold">{{item.name}}</div>
                                  <div class="text-xs opacity-60 mt-1">{{item.description}}</div>
                                  @if (item.type === 'clue') {
                                     <span class="inline-block mt-1 text-[10px] px-1.5 rounded bg-amber-100 text-amber-700">线索</span>
                                  }
                               </div>
                            </div>
                         }
                      </div>
                   }
                </div>
             </div>
          </div>
        }

        @if (showAffinity()) {
          <div class="absolute inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in" (click)="showAffinity.set(false)">
             <div class="rounded-xl shadow-2xl w-full max-w-lg overflow-hidden transition-colors" [ngClass]="theme().modalBg" (click)="$event.stopPropagation()">
                <div class="p-4 border-b flex justify-between items-center" [ngClass]="theme().modalHeader">
                   <h3 class="font-bold flex items-center gap-2"><span>❤️</span> 人物好感度</h3>
                   <button (click)="showAffinity.set(false)" class="opacity-50 hover:opacity-100">✕</button>
                </div>
                <div class="p-6 max-h-[60vh] overflow-y-auto">
                   <div class="grid gap-4">
                      @for (npc of npcList(); track npc.id) {
                         <div class="flex items-center gap-4 p-3 border rounded-lg" [ngClass]="theme().modalItemBorder">
                            <div class="w-14 h-14 rounded-full overflow-hidden shrink-0 border" [ngClass]="theme().modalItemBorder">
                               <img [src]="npc.avatar || 'https://via.placeholder.com/100'" class="w-full h-full object-cover">
                            </div>
                            <div class="flex-1">
                               <div class="flex justify-between items-center mb-1">
                                  <span class="font-bold">{{npc.name}}</span>
                                  <span class="font-bold text-pink-600 text-lg">{{getNpcAffinity(npc.id)}} <span class="text-xs text-pink-300">pts</span></span>
                               </div>
                               <div class="w-full rounded-full h-2 overflow-hidden" [ngClass]="theme().modalIconBg">
                                  <div class="bg-pink-500 h-full rounded-full transition-all duration-500" [style.width.%]="getNpcAffinity(npc.id)"></div>
                               </div>
                               <p class="text-xs opacity-60 mt-2 line-clamp-1">{{npc.description}}</p>
                            </div>
                         </div>
                      }
                   </div>
                </div>
             </div>
          </div>
        }

      </div>
    </div>
  `,
  styles: [`
    @keyframes fadeInUp {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    .animate-fade-in-up {
      animation: fadeInUp 0.4s ease-out forwards;
    }
    .animate-fade-in {
      animation: fadeIn 0.3s ease-out forwards;
    }
    /* Hide scrollbar but keep functionality */
    .scrollbar-hide::-webkit-scrollbar {
        display: none;
    }
    .scrollbar-hide {
        -ms-overflow-style: none;
        scrollbar-width: none;
    }
  `]
})
export class PreviewComponent implements OnInit, AfterViewChecked {
  data = inject(GameDataService);
  
  @ViewChild('scrollContainer') scrollContainer!: ElementRef;

  // Runtime State
  currentNodeId = signal<string>('');
  runtimeVars = signal<Map<string, number>>(new Map());
  inventory = signal<Set<string>>(new Set());
  npcAffinities = signal<Map<string, number>>(new Map());
  
  // Dialogue Playback State
  currentDialogueIndex = signal<number>(0);
  
  // Theme State
  currentTheme = signal<ThemeType>('dark');

  // Modal State
  showInventory = signal(false);
  showAffinity = signal(false);

  // Theme Configuration Logic
  theme = computed(() => {
    const t = this.currentTheme();
    // 1. Dark Theme
    if (t === 'dark') {
      return {
        bg: 'bg-slate-800',
        panelBorder: 'border-slate-600 bg-slate-900',
        sidebar: 'bg-slate-900 border-slate-700 text-slate-300',
        sidebarBorder: 'border-slate-800',
        avatarBorder: 'border-slate-700 bg-slate-800',
        badge: 'bg-slate-800 text-slate-500',
        statCard: 'bg-slate-800/50 border-slate-700/50',
        progressBarBg: 'bg-slate-700',
        progressBarFill: 'bg-blue-600',
        iconBtn: 'bg-slate-800 hover:bg-slate-700 text-slate-300',
        mainBg: 'bg-slate-900',
        scrollArea: 'scrollbar-hide',
        imageGradient: 'from-slate-900 via-transparent to-transparent',
        
        // Chat Styles
        speechBubble: 'bg-slate-800 text-slate-100 border border-slate-700',
        narrationBox: 'bg-black/20 text-slate-300 border-slate-800/50 italic',
        
        proseColor: 'text-slate-300 prose-invert',
        dividerColor: 'border-slate-800',
        primaryBtn: 'bg-slate-100 text-slate-900 hover:bg-white',
        choiceBtn: 'bg-slate-800 hover:bg-blue-900/30 text-slate-200 border-slate-700 hover:border-blue-500',
        continueBtn: 'bg-slate-800/50 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border-slate-800 hover:border-slate-600',
        
        modalBg: 'bg-slate-800 text-white',
        modalHeader: 'border-slate-700 bg-slate-900',
        modalItemBorder: 'border-slate-700',
        modalIconBg: 'bg-slate-700',
      };
    } 
    // 2. Light Theme
    else if (t === 'light') {
       return {
        bg: 'bg-gray-200',
        panelBorder: 'border-white bg-white',
        sidebar: 'bg-white border-slate-100 text-slate-600',
        sidebarBorder: 'border-slate-100',
        avatarBorder: 'border-slate-200 bg-slate-50',
        badge: 'bg-slate-100 text-slate-500',
        statCard: 'bg-slate-50 border-slate-100',
        progressBarBg: 'bg-slate-200',
        progressBarFill: 'bg-indigo-500',
        iconBtn: 'bg-slate-50 hover:bg-slate-100 text-slate-600',
        mainBg: 'bg-white',
        scrollArea: 'scrollbar-hide',
        imageGradient: 'from-white via-transparent to-transparent',
        
        // Chat Styles
        speechBubble: 'bg-white text-slate-800 border border-slate-100 shadow-sm',
        narrationBox: 'bg-slate-50 text-slate-600 border-slate-100 italic',
        
        proseColor: 'text-slate-700 prose-slate',
        dividerColor: 'border-slate-100',
        primaryBtn: 'bg-blue-600 text-white hover:bg-blue-700',
        choiceBtn: 'bg-white hover:bg-blue-50 text-slate-700 border-slate-200 hover:border-blue-300 hover:text-blue-700',
        continueBtn: 'bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-800 border-slate-200 hover:border-slate-300',
        
        modalBg: 'bg-white text-slate-800',
        modalHeader: 'border-slate-100 bg-slate-50',
        modalItemBorder: 'border-slate-200',
        modalIconBg: 'bg-slate-100',
       };
    } 
    // 3. Retro Theme
    else {
       return {
        bg: 'bg-[#e3dac9]',
        panelBorder: 'border-[#8B4513]/20 bg-[#fdf6e3]',
        sidebar: 'bg-[#f5e6d3] border-[#8B4513]/10 text-[#5c4033]',
        sidebarBorder: 'border-[#8B4513]/10',
        avatarBorder: 'border-[#8B4513]/30 bg-[#eaddcf]',
        badge: 'bg-[#eaddcf] text-[#8B4513]',
        statCard: 'bg-[#eaddcf]/50 border-[#8B4513]/10',
        progressBarBg: 'bg-[#dcc5b0]',
        progressBarFill: 'bg-[#8B4513]',
        iconBtn: 'bg-[#eaddcf] hover:bg-[#dcc5b0] text-[#5c4033]',
        mainBg: 'bg-[#fdf6e3]',
        scrollArea: 'scrollbar-hide',
        imageGradient: 'from-[#fdf6e3] via-transparent to-transparent',
        
        // Chat Styles
        speechBubble: 'bg-[#fffbf0] text-[#5c4033] border border-[#8B4513]/20 font-serif',
        narrationBox: 'bg-[#f5e6d3]/50 text-[#8B4513] border-[#8B4513]/10 font-serif italic',

        proseColor: 'text-[#4a3b32] prose-stone',
        dividerColor: 'border-[#8B4513]/10',
        primaryBtn: 'bg-[#8B4513] text-[#fdf6e3] hover:bg-[#6d360f] font-serif',
        choiceBtn: 'bg-[#fffbf0] hover:bg-[#f5e6d3] text-[#5c4033] border-[#8B4513]/20 hover:border-[#8B4513]/40 font-serif',
        continueBtn: 'bg-transparent hover:bg-[#8B4513]/5 text-[#8B4513]/60 hover:text-[#8B4513] border-[#8B4513]/20 hover:border-[#8B4513]/40 font-serif',
        modalBg: 'bg-[#fdf6e3] text-[#5c4033] font-serif',
        modalHeader: 'border-[#8B4513]/10 bg-[#f5e6d3]',
        modalItemBorder: 'border-[#8B4513]/20',
        modalIconBg: 'bg-[#f5e6d3]',
       };
    }
  });

  // Computed
  currentNode = computed(() => this.data.project().nodes.find(n => n.id === this.currentNodeId()));
  
  // RETURN ALL SEGMENTS UP TO CURRENT INDEX (Chat Log Style)
  visibleSegments = computed(() => {
    const node = this.currentNode();
    if (!node || !node.dialogue) return [];
    return node.dialogue.slice(0, this.currentDialogueIndex() + 1);
  });
  
  isEndOfDialogue = computed(() => {
    const node = this.currentNode();
    if (!node || !node.dialogue) return true;
    return this.currentDialogueIndex() >= node.dialogue.length - 1;
  });

  visibleVars = computed(() => {
    const res: {id: string, name: string, value: number}[] = [];
    this.data.project().variables.forEach(v => {
      if (v.visible !== false) {
          res.push({
            id: v.id,
            name: v.name,
            value: this.runtimeVars().get(v.id) || 0
          });
      }
    });
    return res;
  });

  inventoryList = computed(() => {
     const currentInv = this.inventory();
     return this.data.project().items.filter(item => currentInv.has(item.id));
  });

  npcList = computed(() => this.data.project().npcs);

  availableChoices = computed(() => {
    const node = this.currentNode();
    if (!node) return [];
    if (!this.isEndOfDialogue()) return [];
    return node.choices.filter(choice => this.checkConditions(choice));
  });

  constructor() {
    // Reset dialogue index when node changes
    effect(() => {
       const id = this.currentNodeId();
       // Use setTimeout to allow render cycle to complete before resetting state
       setTimeout(() => {
          this.currentDialogueIndex.set(0);
          this.scrollToBottom();
       }, 0);
    });

    // Auto scroll when dialogue advances
    effect(() => {
       const idx = this.currentDialogueIndex();
       setTimeout(() => this.scrollToBottom(), 50);
    });
  }

  ngOnInit() {
    this.restart();
  }

  ngAfterViewChecked() {
    // Optional: aggressive scrolling if content loads late
  }

  scrollToBottom() {
     if (this.scrollContainer) {
        const el = this.scrollContainer.nativeElement;
        el.scrollTop = el.scrollHeight;
     }
  }

  setTheme(t: ThemeType) {
    this.currentTheme.set(t);
  }

  getSpeaker(id: string) {
     return this.data.project().npcs.find(n => n.id === id);
  }

  isLastVisible(seg: DialogueSegment) {
     const all = this.visibleSegments();
     return all[all.length - 1] === seg && !this.isEndOfDialogue();
  }

  restart() {
    const initialVars = new Map<string, number>();
    this.data.project().variables.forEach(v => {
      initialVars.set(v.id, v.initialValue);
    });
    this.runtimeVars.set(initialVars);
    
    this.inventory.set(new Set());

    const initialAffinities = new Map<string, number>();
    this.data.project().npcs.forEach(npc => {
       initialAffinities.set(npc.id, npc.initialAffinity);
    });
    this.npcAffinities.set(initialAffinities);
    
    this.currentNodeId.set(this.data.project().startNodeId);
    this.currentDialogueIndex.set(0);
  }

  getNpcAffinity(id: string): number {
     return this.npcAffinities().get(id) || 0;
  }

  checkConditions(choice: Choice): boolean {
    if (!choice.conditions || choice.conditions.length === 0) return true;
    return choice.conditions.every(cond => {
       if (cond.type.startsWith('var')) {
          const currentVal = this.runtimeVars().get(cond.targetId) || 0;
          if (cond.type === 'var_gt') return currentVal > cond.value;
          if (cond.type === 'var_lt') return currentVal < cond.value;
          if (cond.type === 'var_eq') return currentVal === cond.value;
       }
       if (cond.type === 'has_item') return this.inventory().has(cond.targetId);
       if (cond.type === '!has_item') return !this.inventory().has(cond.targetId);
       if (cond.type.startsWith('affinity')) {
          const currentAffinity = this.npcAffinities().get(cond.targetId) || 0;
          if (cond.type === 'affinity_gt') return currentAffinity > cond.value;
          if (cond.type === 'affinity_lt') return currentAffinity < cond.value;
       }
       return true;
    });
  }

  onScreenClick() {
    // If not at the end of dialogue, advance dialogue
    if (!this.isEndOfDialogue()) {
       this.currentDialogueIndex.update(i => i + 1);
    }
  }

  makeChoice(choice: Choice) {
    this.applyEffects(choice.effects);
    if (choice.targetNodeId) {
       this.currentNodeId.set(choice.targetNodeId);
       // Index reset handled by effect
    }
  }

  continueStory() {
     const nextId = this.currentNode()?.nextNodeId;
     if (nextId) {
        this.currentNodeId.set(nextId);
        // Index reset handled by effect
     }
  }

  private applyEffects(effects: Effect[]) {
    this.runtimeVars.update(vars => {
      const newVars = new Map<string, number>(vars);
      for (const eff of effects) {
        if (eff.type === 'var_add') {
          const old = newVars.get(eff.targetId) ?? 0;
          newVars.set(eff.targetId, old + eff.value);
        } else if (eff.type === 'var_sub') {
          const old = newVars.get(eff.targetId) ?? 0;
          newVars.set(eff.targetId, old - eff.value);
        } else if (eff.type === 'var_set') {
          newVars.set(eff.targetId, eff.value);
        }
      }
      return newVars;
    });

    this.inventory.update(inv => {
      const newInv = new Set(inv);
      for (const eff of effects) {
        if (eff.type === 'get_item') newInv.add(eff.targetId);
        else if (eff.type === 'lose_item') newInv.delete(eff.targetId);
      }
      return newInv;
    });

    this.npcAffinities.update(affs => {
       const newAffs = new Map<string, number>(affs);
       for (const eff of effects) {
          if (eff.type === 'affinity_add') {
             const old = newAffs.get(eff.targetId) ?? 0;
             newAffs.set(eff.targetId, old + eff.value);
          } else if (eff.type === 'affinity_sub') {
             const old = newAffs.get(eff.targetId) ?? 0;
             newAffs.set(eff.targetId, old - eff.value);
          }
       }
       return newAffs;
    });
  }
}