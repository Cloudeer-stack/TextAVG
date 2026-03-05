import { Component, inject, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GameDataService, StoryNode, Choice, Condition, Effect, DialogueSegment } from '../../services/game-data.service';

@Component({
  selector: 'app-node-editor',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (activeNode(); as node) {
      <div class="h-full flex flex-col bg-white border-l border-slate-200 overflow-y-auto">
        
        <!-- Header -->
        <div class="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50 sticky top-0 z-10 shadow-sm">
          <div class="flex-1 mr-4">
            <span class="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              节点编辑器
              @if (isStartNode(node.id)) {
                 <span class="bg-green-100 text-green-700 px-2 py-0.5 rounded-full text-[10px] border border-green-200">开始节点</span>
              }
            </span>
            <div class="flex items-center gap-2 mt-1">
              <input [(ngModel)]="node.title" (ngModelChange)="save()" class="bg-white text-black border border-slate-300 rounded px-2 py-1 font-bold w-full focus:ring-2 focus:ring-primary" placeholder="场景标题">
              <span class="text-xs text-slate-500 font-mono whitespace-nowrap hidden md:inline">ID: {{node.id}}</span>
            </div>
          </div>
          
          <!-- Header Actions -->
          <div class="flex items-center gap-2">
             @if (!isStartNode(node.id)) {
                <button (click)="setAsStart(node.id)" class="text-xs bg-slate-200 hover:bg-green-600 hover:text-white text-slate-600 px-3 py-1.5 rounded transition-colors" title="设为游戏开始节点">
                   设为开始
                </button>
             }
          </div>
        </div>

        <div class="p-6 space-y-8">
          
          <!-- Scene Setup -->
          <div class="space-y-4">
            <div>
               <label class="block text-sm font-medium text-slate-600 mb-1">场景背景图片</label>
               <div class="flex gap-2">
                  <input [(ngModel)]="node.backgroundImage" (ngModelChange)="save()" class="w-full rounded-lg bg-white text-black border border-slate-300 text-sm" placeholder="https://...">
                  <button (click)="sceneFileInput.click()" class="flex-shrink-0 bg-slate-200 text-slate-600 px-3 py-1 rounded text-xs hover:bg-slate-300 flex items-center gap-1 border border-slate-300" title="上传本地图片">
                    📁
                  </button>
                  <input #sceneFileInput type="file" class="hidden" accept="image/*" (change)="handleImageUpload($event, node)">
               </div>
               @if (node.backgroundImage) {
                 <div class="mt-2 rounded-lg overflow-hidden border border-slate-200 h-32 w-full relative group bg-slate-100">
                   <img [src]="node.backgroundImage" class="w-full h-full object-cover">
                 </div>
               }
            </div>
            
            <div>
               <label class="block text-sm font-medium text-slate-600 mb-1">节点类型</label>
               <div class="flex gap-4">
                  <label class="flex items-center gap-2">
                    <input type="radio" [(ngModel)]="node.type" (ngModelChange)="save()" value="normal" name="nodeType" class="text-primary focus:ring-primary">
                    <span class="text-slate-700">普通剧情</span>
                  </label>
                  <label class="flex items-center gap-2">
                    <input type="radio" [(ngModel)]="node.type" (ngModelChange)="save()" value="ending" name="nodeType" class="text-primary focus:ring-primary">
                    <span class="text-slate-700">结局节点</span>
                  </label>
               </div>
            </div>
          </div>

          <!-- Script / Dialogue Editor -->
          <div class="border-t border-slate-200 pt-6">
             <div class="flex justify-between items-center mb-4">
               <h3 class="text-sm font-bold text-slate-700 uppercase">剧本内容 (Script)</h3>
               <button (click)="addDialogueSegment(node)" class="text-xs bg-slate-100 text-slate-700 border border-slate-300 px-3 py-1 rounded hover:bg-slate-200 font-medium">+ 添加台词</button>
             </div>
             
             <div class="space-y-3">
               @for (seg of node.dialogue; track seg.id; let i = $index) {
                  <div class="flex gap-2 items-start group">
                     <!-- Drag Handle / Index -->
                     <div class="flex flex-col gap-1 mt-2 text-slate-300">
                        <span class="text-[10px] font-mono">{{i + 1}}</span>
                        <div class="flex flex-col">
                           <button [disabled]="i === 0" (click)="moveSegment(node, i, -1)" class="hover:text-blue-500 disabled:opacity-20">▲</button>
                           <button [disabled]="i === node.dialogue.length - 1" (click)="moveSegment(node, i, 1)" class="hover:text-blue-500 disabled:opacity-20">▼</button>
                        </div>
                     </div>

                     <div class="flex-1 bg-slate-50 border border-slate-200 rounded-lg p-3">
                        <div class="flex justify-between items-center mb-2">
                           <select [(ngModel)]="seg.speakerId" (ngModelChange)="save()" class="text-xs border-slate-200 rounded bg-white py-1 pl-2 pr-6 focus:ring-1 focus:ring-primary font-bold text-slate-700">
                              <option [ngValue]="undefined">旁白 (Narration)</option>
                              @for (npc of gameData.project().npcs; track npc.id) {
                                 <option [value]="npc.id">{{npc.name}}</option>
                              }
                           </select>
                           <button (click)="removeSegment(node, i)" class="text-slate-300 hover:text-red-500 text-xs">删除</button>
                        </div>
                        <textarea 
                           [(ngModel)]="seg.text" 
                           (ngModelChange)="save()"
                           rows="2" 
                           class="w-full text-sm bg-white border-slate-200 rounded text-slate-800 p-2 focus:ring-blue-500 focus:border-blue-500"
                           placeholder="输入台词或旁白文本..."></textarea>
                     </div>
                  </div>
               }
               @if (!node.dialogue || node.dialogue.length === 0) {
                  <div class="text-center py-8 bg-slate-50 rounded-lg border border-dashed border-slate-300 text-slate-400 text-sm">
                     暂无剧本内容，点击右上角添加。
                  </div>
               }
             </div>
          </div>

          <!-- Choices Section -->
          @if (node.type === 'normal') {
            <div class="border-t border-slate-200 pt-6">
              
              <!-- Logic for Choices OR Linear Flow -->
              <div class="flex justify-between items-center mb-4">
                <h3 class="text-sm font-bold text-slate-700 uppercase">剧情流向 (Choices)</h3>
                <button (click)="addChoice(node)" class="text-xs bg-blue-50 text-blue-600 px-3 py-1 rounded hover:bg-blue-100 font-medium">+ 添加选项分支</button>
              </div>

              <!-- Case 1: Has Choices -->
              @if (node.choices.length > 0) {
                 <div class="space-y-4">
                  @for (choice of node.choices; track choice.id; let i = $index) {
                    <div class="bg-slate-50 border border-slate-200 rounded-lg p-4">
                      
                      <!-- Flex Container for Inputs and Delete Button -->
                      <div class="flex items-start gap-3 mb-3">
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 flex-1">
                          <input [(ngModel)]="choice.text" (ngModelChange)="save()" placeholder="选项文本" class="rounded bg-white text-black border border-slate-300 text-sm py-2">
                          <select [(ngModel)]="choice.targetNodeId" (ngModelChange)="save()" class="rounded bg-white text-black border border-slate-300 text-sm py-2">
                            <option value="">-- 跳转至 --</option>
                            @for (n of gameData.project().nodes; track n.id) {
                              <option [value]="n.id">{{n.title}} ({{n.id}})</option>
                            }
                          </select>
                        </div>

                        <!-- Delete Button -->
                        <button (click)="removeChoice(node, i)" class="text-slate-400 hover:text-red-500 transition-colors p-2 hover:bg-slate-100 rounded shrink-0 mt-0.5" title="删除此选项">
                           <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                      </div>

                      <!-- Conditions Logic -->
                      <div class="mb-3 bg-white p-2 rounded border border-slate-200">
                        <div class="flex items-center justify-between mb-2">
                           <span class="text-xs font-bold text-amber-600 uppercase">出现条件</span>
                           <button (click)="addCondition(choice)" class="text-[10px] bg-amber-50 text-amber-600 border border-amber-200 px-2 py-0.5 rounded hover:bg-amber-100">+ 条件</button>
                        </div>
                        
                        <div class="space-y-2">
                           @for (cond of choice.conditions; track $index) {
                              <div class="flex flex-wrap items-center gap-2 text-xs">
                                 <!-- Logic Type Selector -->
                                 <select [ngModel]="getConditionCategory(cond)" (ngModelChange)="changeConditionCategory(cond, $event)" class="rounded border-slate-200 py-1 bg-white text-black w-20">
                                    <option value="var">变量</option>
                                    <option value="item">道具</option>
                                    <option value="affinity">好感</option>
                                 </select>

                                 <!-- 1. Variable Logic -->
                                 @if (getConditionCategory(cond) === 'var') {
                                    <select [(ngModel)]="cond.targetId" (ngModelChange)="save()" class="rounded border-slate-200 py-1 flex-1 min-w-[100px] bg-white text-black">
                                       @for (v of gameData.project().variables; track v.id) { <option [value]="v.id">{{v.name}}</option> }
                                    </select>
                                    <select [(ngModel)]="cond.type" (ngModelChange)="save()" class="rounded border-slate-200 py-1 w-14 bg-white text-black">
                                       <option value="var_gt">&gt;</option>
                                       <option value="var_lt">&lt;</option>
                                       <option value="var_eq">=</option>
                                    </select>
                                    <input type="number" [(ngModel)]="cond.value" (ngModelChange)="save()" class="w-16 rounded border-slate-200 py-1 bg-white text-black">
                                 }

                                 <!-- 2. Item Logic -->
                                 @if (getConditionCategory(cond) === 'item') {
                                    <select [(ngModel)]="cond.targetId" (ngModelChange)="save()" class="rounded border-slate-200 py-1 flex-1 min-w-[100px] bg-white text-black">
                                       @for (i of gameData.project().items; track i.id) { <option [value]="i.id">{{i.name}}</option> }
                                    </select>
                                    <select [(ngModel)]="cond.type" (ngModelChange)="save()" class="rounded border-slate-200 py-1 w-24 bg-white text-black">
                                       <option value="has_item">拥有</option>
                                       <option value="!has_item">未拥有</option>
                                    </select>
                                 }

                                 <!-- 3. Affinity Logic -->
                                 @if (getConditionCategory(cond) === 'affinity') {
                                    <select [(ngModel)]="cond.targetId" (ngModelChange)="save()" class="rounded border-slate-200 py-1 flex-1 min-w-[100px] bg-white text-black">
                                       @for (n of gameData.project().npcs; track n.id) { <option [value]="n.id">{{n.name}}</option> }
                                    </select>
                                    <select [(ngModel)]="cond.type" (ngModelChange)="save()" class="rounded border-slate-200 py-1 w-14 bg-white text-black">
                                       <option value="affinity_gt">&gt;</option>
                                       <option value="affinity_lt">&lt;</option>
                                    </select>
                                    <input type="number" [(ngModel)]="cond.value" (ngModelChange)="save()" class="w-16 rounded border-slate-200 py-1 bg-white text-black">
                                 }

                                 <button (click)="removeCondition(choice, $index)" class="text-red-400 hover:text-red-600 px-1">✕</button>
                              </div>
                           }
                           @if (choice.conditions.length === 0) {
                              <p class="text-[10px] text-slate-400 italic">无条件 (默认显示)</p>
                           }
                        </div>
                      </div>

                      <!-- Effects Logic -->
                      <div class="bg-white p-2 rounded border border-slate-200">
                        <div class="flex items-center justify-between mb-2">
                           <span class="text-xs font-bold text-green-600 uppercase">选择结果 (效果)</span>
                           <button (click)="addEffect(choice)" class="text-[10px] bg-green-50 text-green-600 border border-green-200 px-2 py-0.5 rounded hover:bg-green-100">+ 效果</button>
                        </div>
                        
                        <div class="space-y-2">
                           @for (eff of choice.effects; track $index) {
                              <div class="flex flex-wrap items-center gap-2 text-xs">
                                 <!-- Logic Type Selector -->
                                 <select [ngModel]="getEffectCategory(eff)" (ngModelChange)="changeEffectCategory(eff, $event)" class="rounded border-slate-200 py-1 bg-white text-black w-20">
                                    <option value="var">变量</option>
                                    <option value="item">道具</option>
                                    <option value="affinity">好感</option>
                                 </select>

                                 <!-- 1. Variable Effects -->
                                 @if (getEffectCategory(eff) === 'var') {
                                    <select [(ngModel)]="eff.targetId" (ngModelChange)="save()" class="rounded border-slate-200 py-1 flex-1 min-w-[100px] bg-white text-black">
                                       @for (v of gameData.project().variables; track v.id) { <option [value]="v.id">{{v.name}}</option> }
                                    </select>
                                    <select [(ngModel)]="eff.type" (ngModelChange)="save()" class="rounded border-slate-200 py-1 w-16 bg-white text-black">
                                       <option value="var_add">+</option>
                                       <option value="var_sub">-</option>
                                       <option value="var_set">=</option>
                                    </select>
                                    <input type="number" [(ngModel)]="eff.value" (ngModelChange)="save()" class="w-16 rounded border-slate-200 py-1 bg-white text-black">
                                 }

                                 <!-- 2. Item Effects -->
                                 @if (getEffectCategory(eff) === 'item') {
                                    <select [(ngModel)]="eff.targetId" (ngModelChange)="save()" class="rounded border-slate-200 py-1 flex-1 min-w-[100px] bg-white text-black">
                                       @for (i of gameData.project().items; track i.id) { <option [value]="i.id">{{i.name}}</option> }
                                    </select>
                                    <select [(ngModel)]="eff.type" (ngModelChange)="save()" class="rounded border-slate-200 py-1 w-20 bg-white text-black">
                                       <option value="get_item">获得</option>
                                       <option value="lose_item">失去</option>
                                    </select>
                                 }

                                 <!-- 3. Affinity Effects -->
                                 @if (getEffectCategory(eff) === 'affinity') {
                                    <select [(ngModel)]="eff.targetId" (ngModelChange)="save()" class="rounded border-slate-200 py-1 flex-1 min-w-[100px] bg-white text-black">
                                       @for (n of gameData.project().npcs; track n.id) { <option [value]="n.id">{{n.name}}</option> }
                                    </select>
                                    <select [(ngModel)]="eff.type" (ngModelChange)="save()" class="rounded border-slate-200 py-1 w-16 bg-white text-black">
                                       <option value="affinity_add">+</option>
                                       <option value="affinity_sub">-</option>
                                    </select>
                                    <input type="number" [(ngModel)]="eff.value" (ngModelChange)="save()" class="w-16 rounded border-slate-200 py-1 bg-white text-black">
                                 }

                                 <button (click)="removeEffect(choice, $index)" class="text-red-400 hover:text-red-600 px-1">✕</button>
                              </div>
                           }
                           @if (choice.effects.length === 0) {
                              <p class="text-[10px] text-slate-400 italic">无额外效果</p>
                           }
                        </div>
                      </div>

                    </div>
                  }
                </div>
              } 
              <!-- Case 2: No Choices (Linear) -->
              @else {
                <div class="bg-blue-50 border border-blue-100 rounded-lg p-4 flex items-center gap-3">
                   <div class="text-sm text-blue-800 font-medium whitespace-nowrap">下一节点 (继续)</div>
                   <select [(ngModel)]="node.nextNodeId" (ngModelChange)="save()" class="rounded bg-white text-black border border-slate-300 text-sm w-full">
                      <option [ngValue]="undefined">-- 无 (结束) --</option>
                      @for (n of gameData.project().nodes; track n.id) {
                        @if (n.id !== node.id) {
                           <option [value]="n.id">{{n.title}} ({{n.id}})</option>
                        }
                      }
                   </select>
                </div>
                <p class="text-xs text-slate-400 mt-2 ml-1">当前没有选项分支，游戏将显示“继续”按钮并直接跳转到选定的节点。</p>
              }

            </div>
          }
        </div>
      </div>
    } @else {
      <div class="h-full flex items-center justify-center text-slate-400 bg-slate-50">
        <div class="text-center">
          <p>请选择左侧的场景节点</p>
        </div>
      </div>
    }
  `
})
export class NodeEditorComponent {
  gameData = inject(GameDataService);
  activeNode = computed(() => {
    const id = this.gameData.selectedNodeId();
    return this.gameData.project().nodes.find(n => n.id === id);
  });
  
  save() {
    const node = this.activeNode();
    if (node) {
       this.gameData.updateNode({...node}); 
    }
  }

  isStartNode(id: string): boolean {
    return this.gameData.project().startNodeId === id;
  }

  setAsStart(id: string) {
    this.gameData.setStartNode(id);
  }

  // --- Dialogue Segments ---

  addDialogueSegment(node: StoryNode) {
    if (!node.dialogue) node.dialogue = [];
    node.dialogue.push({
      id: `d_${Date.now()}`,
      text: '',
      speakerId: undefined // Default narration
    });
    this.save();
  }

  removeSegment(node: StoryNode, index: number) {
    node.dialogue.splice(index, 1);
    this.save();
  }

  moveSegment(node: StoryNode, index: number, direction: number) {
    const newIndex = index + direction;
    if (newIndex >= 0 && newIndex < node.dialogue.length) {
       const seg = node.dialogue[index];
       node.dialogue.splice(index, 1);
       node.dialogue.splice(newIndex, 0, seg);
       this.save();
    }
  }

  // --- Choices ---

  addChoice(node: StoryNode) {
    const newChoice: Choice = {
      id: `c_${Date.now()}`,
      text: '新选项',
      targetNodeId: '',
      conditions: [],
      effects: []
    };
    node.choices.push(newChoice);
    this.save();
  }

  removeChoice(node: StoryNode, index: number) {
    const newChoices = [...node.choices];
    newChoices.splice(index, 1);
    const updatedNode = { ...node, choices: newChoices };
    this.gameData.updateNode(updatedNode);
  }

  // --- Condition Logic ---

  getConditionCategory(cond: Condition): 'var' | 'item' | 'affinity' {
     if (cond.type.includes('item')) return 'item';
     if (cond.type.includes('affinity')) return 'affinity';
     return 'var';
  }

  changeConditionCategory(cond: Condition, category: string) {
     if (category === 'var') {
        const v = this.gameData.project().variables[0];
        cond.type = 'var_gt';
        cond.targetId = v ? v.id : '';
        cond.value = 0;
     } else if (category === 'item') {
        const i = this.gameData.project().items[0];
        cond.type = 'has_item';
        cond.targetId = i ? i.id : '';
        cond.value = 0;
     } else if (category === 'affinity') {
        const n = this.gameData.project().npcs[0];
        cond.type = 'affinity_gt';
        cond.targetId = n ? n.id : '';
        cond.value = 0;
     }
     this.save();
  }

  addCondition(choice: Choice) {
    const vars = this.gameData.project().variables;
    if (vars.length > 0) {
       choice.conditions.push({ type: 'var_gt', targetId: vars[0].id, value: 0 });
       this.save();
       return;
    } 
    const items = this.gameData.project().items;
    if (items.length > 0) {
       choice.conditions.push({ type: 'has_item', targetId: items[0].id, value: 0 });
       this.save();
       return;
    }
    const npcs = this.gameData.project().npcs;
    if (npcs.length > 0) {
       choice.conditions.push({ type: 'affinity_gt', targetId: npcs[0].id, value: 0 });
       this.save();
       return;
    }
    alert("请先在数据库中添加变量、物品或角色");
  }

  removeCondition(choice: Choice, index: number) {
    choice.conditions.splice(index, 1);
    this.save();
  }

  // --- Effect Logic ---
  
  getEffectCategory(eff: Effect): 'var' | 'item' | 'affinity' {
     if (eff.type.includes('item')) return 'item';
     if (eff.type.includes('affinity')) return 'affinity';
     return 'var';
  }

  changeEffectCategory(eff: Effect, category: string) {
     if (category === 'var') {
        const v = this.gameData.project().variables[0];
        eff.type = 'var_add';
        eff.targetId = v ? v.id : '';
        eff.value = 1;
     } else if (category === 'item') {
        const i = this.gameData.project().items[0];
        eff.type = 'get_item';
        eff.targetId = i ? i.id : '';
        eff.value = 0;
     } else if (category === 'affinity') {
        const n = this.gameData.project().npcs[0];
        eff.type = 'affinity_add';
        eff.targetId = n ? n.id : '';
        eff.value = 1;
     }
     this.save();
  }

  addEffect(choice: Choice) {
    const vars = this.gameData.project().variables;
    if (vars.length > 0) {
       choice.effects.push({ type: 'var_add', targetId: vars[0].id, value: 1 });
       this.save();
       return;
    }
    const items = this.gameData.project().items;
    if (items.length > 0) {
       choice.effects.push({ type: 'get_item', targetId: items[0].id, value: 0 });
       this.save();
       return;
    }
    const npcs = this.gameData.project().npcs;
    if (npcs.length > 0) {
       choice.effects.push({ type: 'affinity_add', targetId: npcs[0].id, value: 1 });
       this.save();
       return;
    }
    alert("请先在数据库中添加变量、物品或角色");
  }

  removeEffect(choice: Choice, index: number) {
    choice.effects.splice(index, 1);
    this.save();
  }

  // --- Image Handling ---

  handleImageUpload(event: any, node: StoryNode) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        node.backgroundImage = e.target?.result as string;
        this.save();
      };
      reader.readAsDataURL(file);
    }
  }
}