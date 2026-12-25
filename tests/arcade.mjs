import assert from 'node:assert/strict'
import {vaultHint,vaultScore,memoryDeck,memoryScore,snowScore,snowRounds,quizScore,quiz,shuffled} from '../app/arcade.js'
assert.deepEqual(vaultHint([0,1,2,3],[0,1,2,3]),{exact:4,elsewhere:0})
assert.deepEqual(vaultHint([0,0,1,2],[0,1,0,0]),{exact:1,elsewhere:2})
assert.deepEqual(vaultHint([0,0,1,1],[0,0,0,0]),{exact:2,elsewhere:0})
assert.deepEqual(vaultHint([0,1,2,3],[3,2,1,0]),{exact:0,elsewhere:4})
assert.deepEqual(vaultHint([0,1,2,3],[4,4,4,4]),{exact:0,elsewhere:0})
assert.equal(vaultScore(1,true),100)
assert.equal(vaultScore(8,true),30)
assert.equal(vaultScore(8,false,4),20)
assert.equal(vaultScore(8,false,0),0)
const deck=memoryDeck(()=>.2)
assert.equal(deck.length,16)
for(let i=0;i<8;i++)assert.equal(deck.filter(x=>x===i).length,2)
assert.equal(memoryScore(8),100)
assert.equal(memoryScore(10),92)
assert.equal(memoryScore(100),10)
assert.equal(snowScore(snowRounds,0),100)
assert.equal(snowScore(6,2),42)
assert.equal(snowScore(0,3),0)
assert.equal(quiz.length,5)
assert.equal(quizScore(3),60)
assert.equal(quizScore(5),100)
for(const q of quiz){assert.equal(q.a.length,3);assert(q.correct>=0&&q.correct<q.a.length);assert(q.why)}
assert.deepEqual(shuffled([1,2,3],()=>.99),[1,2,3])
assert.deepEqual(shuffled([1,2,3],()=>0),[2,3,1])
console.log('Arcade: Mastermind duplicates, memory pairs and moves, snow score, quiz score and shuffle passed.')

const {lightsRounds,lightsScore,slideScramble,slideMove,slideSolved,slideNeighbors,slideScore,duelWinner,elfMove,duelScore}=await import('../app/arcade.js')
assert.equal(lightsRounds,6);assert.equal(lightsScore(0),0);assert.equal(lightsScore(3),50);assert.equal(lightsScore(6),100)
for(const random of [()=>.1,()=>.9,Math.random]){
 for(let t=0;t<20;t++){
  const {board,solution}=slideScramble(random)
  assert(!slideSolved(board));assert.deepEqual([...board].sort((a,b)=>a-b),[0,1,2,3,4,5,6,7,8])
  let current=board
  for(const move of solution){current=slideMove(current,move);assert(current,'Scramble must have a legal inverse')}
  assert(slideSolved(current))
 }
}
assert.deepEqual(slideNeighbors(4),[1,7,3,5])
assert.equal(slideMove([1,2,3,4,5,6,7,8,0],0),null)
assert.equal(slideScore(20,true),70);assert.equal(slideScore(100,true),20);assert.equal(slideScore(1,false),0)
assert.equal(duelWinner(['elf','elf','elf',null,null,null,null,null,null]),'elf')
assert.equal(duelWinner(['reindeer',null,null,null,'reindeer',null,null,null,'reindeer']),'reindeer')
assert.equal(duelWinner(['reindeer','elf','reindeer','reindeer','elf','elf','elf','reindeer','reindeer']),'draw')
assert.equal(elfMove(['elf','elf',null,'reindeer',null,null,'reindeer',null,null]),2)
assert.equal(elfMove(['reindeer','reindeer',null,null,'elf',null,null,null,null]),2)
assert.equal(duelScore('reindeer'),100);assert.equal(duelScore('draw'),60);assert.equal(duelScore('elf'),20)
console.log('New games: light scoring, always-solvable slides and inverse moves, and duel wins/blocks/draws passed.')
